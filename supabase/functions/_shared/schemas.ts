import { z } from 'zod'

import { normalizeDzMobile } from './rules.ts'

/** Lead types accepted by submit-lead. `reserved_alert` is an alias of `notify`. */
export const FORM_LEAD_TYPES = ['info', 'test_drive', 'purchase', 'contact', 'notify', 'consignment_intake'] as const
export const CLICK_LEAD_TYPES = ['whatsapp_click', 'phone_click'] as const
const TYPE_ALIASES: Record<string, string> = { reserved_alert: 'notify', availability_alert: 'notify' }

export const EVENT_NAMES = [
  'page_view',
  'vehicle_view',
  'search',
  'filter_open',
  'gallery_open',
  'video_play',
  'whatsapp_click',
  'phone_click',
  'share_click',
  'favorite_add',
  'form_start',
  'form_submit',
  'tiktok_link_open',
] as const

const short = (max: number) => z.string().trim().max(max)
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), short(max).optional())

export const utmSchema = z
  .object({
    utm_source: short(100),
    utm_medium: short(100),
    utm_campaign: short(100),
    utm_content: short(100),
    utm_term: short(100),
  })
  .partial()
  .strip()

/** Fields common to every lead: context only, never personal data. */
const context = {
  vehicle_id: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.guid().optional()),
  language: z.enum(['fr', 'ar']).default('fr'),
  session_id: z.string().regex(/^[\w-]{8,64}$/).optional(),
  /** ?src from short links (e.g. tiktok) */
  src: short(32).optional(),
  utm: utmSchema.optional(),
  referrer: short(500).optional(),
  path: short(300).optional(),
}

const wilayaCode = z.string().regex(/^(0[1-9]|[1-4]\d|5[0-8])$/, 'wilaya')

export const intakeVehicleSchema = z
  .object({
    brand_id: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.guid().optional()),
    brand_name: short(80).min(1),
    model_id: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.guid().optional()),
    model_name: short(80).min(1),
    version: optionalText(80),
    year: z.coerce.number().int().min(1950).max(2100),
    mileage_km: z.coerce.number().int().min(0).max(2_000_000),
    fuel: z.enum(['essence', 'diesel', 'gpl', 'hybride', 'electrique']),
    transmission: z.enum(['manuelle', 'automatique']),
    desired_net_price_dzd: z.coerce.number().int().min(1).max(500_000_000),
    condition: z.enum(['new', 'used']).optional(),
    notes: optionalText(1000),
  })
  .strip()

export type IntakeVehiclePayload = z.infer<typeof intakeVehicleSchema>

export const formLeadSchema = z
  .object({
    ...context,
    type: z.enum(FORM_LEAD_TYPES),
    full_name: z.string().trim().min(2).max(80),
    phone: z
      .string()
      .max(30)
      .transform((v, ctx) => {
        const n = normalizeDzMobile(v)
        if (!n) {
          ctx.addIssue({ code: 'custom', message: 'phone' })
          return z.NEVER
        }
        return n
      }),
    wilaya_code: z.preprocess((v) => (v === '' ? undefined : v), wilayaCode.optional()),
    message: optionalText(1000),
    consent: z.literal(true),
    preferred_date: z.iso.date().optional(),
    preferred_slot: z
      .enum(['morning', 'afternoon', '09:00-12:00', '13:00-17:00'])
      .transform((s) => (s === '09:00-12:00' ? 'morning' : s === '13:00-17:00' ? 'afternoon' : s))
      .optional(),
    intake_vehicle: intakeVehicleSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'test_drive') {
      if (!v.preferred_date) ctx.addIssue({ code: 'custom', path: ['preferred_date'], message: 'required' })
      if (!v.preferred_slot) ctx.addIssue({ code: 'custom', path: ['preferred_slot'], message: 'required' })
    }
    if (v.type === 'consignment_intake' && !v.intake_vehicle) {
      ctx.addIssue({ code: 'custom', path: ['intake_vehicle'], message: 'required' })
    }
  })

/** WhatsApp / phone clicks: light lead, no name or phone required. */
export const clickLeadSchema = z.object({ ...context, type: z.enum(CLICK_LEAD_TYPES) })

export type FormLead = z.infer<typeof formLeadSchema>
export type ClickLead = z.infer<typeof clickLeadSchema>
export type LeadInput = FormLead | ClickLead

export function parseLead(body: unknown): { success: true; data: LeadInput } | { success: false; fields: string[] } {
  if (!body || typeof body !== 'object') return { success: false, fields: ['body'] }
  const raw = body as Record<string, unknown>
  const type = typeof raw.type === 'string' ? (TYPE_ALIASES[raw.type] ?? raw.type) : raw.type
  const input = { ...raw, type }
  const schema = (CLICK_LEAD_TYPES as readonly unknown[]).includes(type) ? clickLeadSchema : formLeadSchema
  const r = schema.safeParse(input)
  if (r.success) return { success: true, data: r.data }
  // Field names only: never echo values (personal data)
  return { success: false, fields: [...new Set(r.error.issues.map((i) => String(i.path[0] ?? 'body')))] }
}

export const eventSchema = z.object({
  event: z.enum(EVENT_NAMES),
  session_id: z.string().regex(/^[\w-]{8,64}$/),
  occurred_at: z.iso.datetime({ offset: true }).optional(),
  vehicle_id: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.guid().optional()),
  path: short(300).optional(),
  referrer: short(500).optional(),
  /** ?src / utm_source hint; the final source is resolved server-side */
  source: short(32).optional(),
  language: z.enum(['fr', 'ar']).optional(),
  device: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  props: z
    .record(z.string().max(32), z.union([z.string().max(120), z.number(), z.boolean()]))
    .refine((p) => Object.keys(p).length <= 10, 'too_many_props')
    .optional(),
})
export type AnalyticsEvent = z.infer<typeof eventSchema>
export const MAX_EVENTS_PER_BATCH = 25
