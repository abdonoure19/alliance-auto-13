import { dispatchLeadAlerts, type LeadAlertChannel } from './alerts.ts'
import { clientIp, corsHeaders, hashKey, json, logError, readJson } from './http.ts'
import { checkTestDrive, type OpeningHours, resolveSource, type Slot } from './rules.ts'
import { type FormLead, parseLead } from './schemas.ts'

export interface SubmitLeadDeps {
  /** Calls a Postgres function with the service role */
  rpc: <T>(fn: string, args: Record<string, unknown>) => Promise<T>
  /** site_settings.hours */
  getHours: () => Promise<OpeningHours>
  /** Secret salt for the rate-limit hashes (Supabase secret RATE_LIMIT_SALT) */
  secret: string
  allowedOrigins?: string[]
  /** Own site host: a same-site referrer counts as direct */
  siteHost?: string
  alerts?: LeadAlertChannel[]
  /** EdgeRuntime.waitUntil: alerts run after the response */
  waitUntil?: (p: Promise<unknown>) => void
  now?: () => Date
}

export const LEAD_LIMITS = {
  /** forms, per hashed IP */
  ip: { max: 5, windowSeconds: 600 },
  /** forms, per normalised phone */
  phone: { max: 3, windowSeconds: 3600 },
  /** WhatsApp / phone clicks, per hashed IP (does not eat the form quota) */
  clickIp: { max: 30, windowSeconds: 600 },
} as const

interface SubmitLeadResult {
  lead_id: string
  reference: string
  vehicle_reference: string | null
}

const isForm = (l: { type: string }): l is FormLead => l.type !== 'whatsapp_click' && l.type !== 'phone_click'

/**
 * submit-lead: zod validation, honeypot, rate limits (hashed IP 5/10 min, phone 3/h),
 * test-drive date/slot vs opening hours, then submit_lead() in one transaction
 * (customer upsert by phone, lead, appointment, in-app notifications).
 */
export async function handleSubmitLead(req: Request, deps: SubmitLeadDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const body = await readJson(req)
    if (!body || typeof body !== 'object') return json({ error: 'invalid', fields: ['body'] }, 400, cors)

    // Honeypot: a bot filled the hidden field → fake success, nothing stored
    const honeypot = (body as Record<string, unknown>).website
    if (typeof honeypot === 'string' && honeypot.trim() !== '') return json({ ok: true, reference: null }, 200, cors)

    const parsed = parseLead(body)
    const ipHash = await hashKey(deps.secret, `ip:${clientIp(req)}`)
    const click = parsed.success && !isForm(parsed.data)
    const ipLimit = click ? LEAD_LIMITS.clickIp : LEAD_LIMITS.ip
    const ipOk = await deps.rpc<boolean>('check_rate_limit', {
      p_bucket: click ? 'click_ip' : 'lead_ip',
      p_key_hash: ipHash,
      p_max: ipLimit.max,
      p_window_seconds: ipLimit.windowSeconds,
    })
    if (!ipOk) return json({ error: 'rate_limited' }, 429, { ...cors, 'Retry-After': String(ipLimit.windowSeconds) })
    if (!parsed.success) return json({ error: 'invalid', fields: parsed.fields }, 400, cors)

    const lead = parsed.data
    if (isForm(lead)) {
      const phoneOk = await deps.rpc<boolean>('check_rate_limit', {
        p_bucket: 'lead_phone',
        p_key_hash: await hashKey(deps.secret, `phone:${lead.phone}`),
        p_max: LEAD_LIMITS.phone.max,
        p_window_seconds: LEAD_LIMITS.phone.windowSeconds,
      })
      if (!phoneOk) return json({ error: 'rate_limited' }, 429, { ...cors, 'Retry-After': '3600' })

      if (lead.type === 'test_drive') {
        const check = checkTestDrive(await deps.getHours(), lead.preferred_date!, lead.preferred_slot as Slot, deps.now?.() ?? new Date())
        if (check !== 'ok') return json({ error: check }, 422, cors)
      }
    }

    const source = resolveSource({ src: lead.src, utm_source: lead.utm?.utm_source, referrer: lead.referrer, ownHost: deps.siteHost })
    const result = await deps.rpc<SubmitLeadResult>('submit_lead', {
      p: {
        type: lead.type,
        vehicle_id: lead.vehicle_id ?? null,
        source,
        utm: { ...lead.utm, ...(lead.src ? { src: lead.src } : {}) },
        language: lead.language,
        session_id: lead.session_id ?? null,
        ...(isForm(lead)
          ? {
              full_name: lead.full_name,
              phone: lead.phone,
              wilaya_code: lead.wilaya_code ?? null,
              message: lead.message ?? null,
              preferred_date: lead.preferred_date ?? null,
              preferred_slot: lead.preferred_slot ?? null,
              intake_vehicle: lead.intake_vehicle ?? null,
            }
          : {}),
      },
    })

    if (isForm(lead) && deps.alerts?.length) {
      const sending = dispatchLeadAlerts(deps.alerts, {
        leadId: result.lead_id,
        reference: result.reference,
        type: lead.type,
        source,
        vehicleReference: result.vehicle_reference,
      }).then((failed) => failed.forEach((name) => logError('submit-lead', `alert_failed:${name}`)))
      if (deps.waitUntil) deps.waitUntil(sending)
      else await sending
    }

    return json({ ok: true, reference: result.reference }, 200, cors)
  } catch (e) {
    logError('submit-lead', e instanceof Error ? e.message.slice(0, 60) : 'unknown')
    return json({ error: 'server' }, 500, cors)
  }
}
