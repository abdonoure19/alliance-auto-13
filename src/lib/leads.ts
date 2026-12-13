import { postBeacon, sessionId, track } from '@/lib/analytics'
import { readAttribution } from '@/lib/attribution'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { IntakeVehicleInfo, Lang } from '@/types/database'

export type LeadFormType = 'test_drive' | 'purchase' | 'info' | 'notify' | 'contact' | 'consignment_intake'

/** Form payload sent to the `submit-lead` Edge Function. Nothing is ever inserted from the browser. */
export interface LeadPayload {
  type: LeadFormType
  /** Absent for the general contact form */
  vehicle_id?: string
  full_name: string
  phone: string
  message?: string
  preferred_date?: string
  preferred_slot?: 'morning' | 'afternoon'
  wilaya_code?: string
  intake_vehicle?: IntakeVehicleInfo
  consent: true
  language: Lang
  /** Honeypot: must stay empty */
  website?: string
}

export type LeadErrorCode =
  | 'unavailable'
  | 'network'
  | 'server'
  | 'rate_limited'
  | 'invalid'
  | 'closed_day'
  | 'date_out_of_range'
  | 'slot_unavailable'

export class LeadSubmitError extends Error {
  readonly code: LeadErrorCode
  /** Invalid field names returned by the server (never their values) */
  readonly fields: string[]
  constructor(code: LeadErrorCode, fields: string[] = []) {
    super(code)
    this.name = 'LeadSubmitError'
    this.code = code
    this.fields = fields
  }
}

export interface LeadResult {
  /** Request reference (D-000123); null only for the honeypot's fake success */
  reference: string | null
  /** Dev without Supabase: simulated, nothing sent */
  simulated?: boolean
}

const FUNCTIONS_URL = `${(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')}/functions/v1`

/** Context added to every lead: session, source / UTM, page. No personal data. */
function context() {
  const a = readAttribution()
  return {
    session_id: sessionId(),
    ...(a.src ? { src: a.src } : {}),
    ...(a.utm ? { utm: a.utm } : {}),
    ...(a.referrer ? { referrer: a.referrer } : {}),
    path: window.location.pathname,
  }
}

/** POST to submit-lead (zod, honeypot, rate limits, service-role insert server-side). */
export async function submitLead(payload: LeadPayload): Promise<LeadResult> {
  const body = { ...payload, ...context() }
  // Dev without Supabase: same validation as the server, simulated answer. Dead code in production.
  if (import.meta.env.DEV && !isSupabaseConfigured) {
    const { simulateSubmitLead } = await import('./dev/simulateLeads')
    return simulateSubmitLead(body)
  }
  if (!isSupabaseConfigured) throw new LeadSubmitError('unavailable')

  let res: Response
  try {
    res = await fetch(`${FUNCTIONS_URL}/submit-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new LeadSubmitError('network')
  }
  const data = (await res.json().catch(() => ({}))) as { reference?: string | null; error?: string; fields?: string[] }
  if (res.ok) return { reference: data.reference ?? null }
  const known: LeadErrorCode[] = ['rate_limited', 'invalid', 'closed_day', 'date_out_of_range', 'slot_unavailable']
  const code = known.find((c) => c === data.error) ?? 'server'
  throw new LeadSubmitError(code, data.fields)
}

/**
 * WhatsApp / Appeler click: analytics event + light lead, both sent with keepalive / sendBeacon
 * so the wa.me / tel: navigation is never delayed. Call it from the link's onClick.
 */
export function trackContactClick(kind: 'whatsapp' | 'phone', vehicleId?: string) {
  const type = kind === 'whatsapp' ? 'whatsapp_click' : 'phone_click'
  track(type, { vehicleId, beacon: true })
  const body = { type, ...(vehicleId ? { vehicle_id: vehicleId } : {}), language: document.documentElement.lang === 'ar' ? 'ar' : 'fr', ...context() }
  if (import.meta.env.DEV && !isSupabaseConfigured) {
    console.debug('[submit-lead · simulation]', type, body)
    return
  }
  if (isSupabaseConfigured) postBeacon(`${FUNCTIONS_URL}/submit-lead`, body, true)
}
