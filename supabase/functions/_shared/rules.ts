// Business rules shared by the Edge Functions (Deno), their tests (Vitest) and the web app.
// Pure TypeScript, Web APIs only: no Deno / Node / DOM specific import.

// ---------------------------------------------------------------------------
// Algerian phone numbers
// ---------------------------------------------------------------------------

/**
 * Mobile numbers only (lead forms): 05/06/07 + 8 digits, or +213 / 00213 / 213 + 9 digits,
 * with spaces, dots, dashes or parentheses. Returns +213XXXXXXXXX or null.
 */
export function normalizeDzMobile(input: string): string | null {
  const s = input.replace(/[\s.\-()]/g, '')
  const national = /^(?:\+213|00213|213|0)([567]\d{8})$/.exec(s)?.[1]
  return national ? `+213${national}` : null
}

// ---------------------------------------------------------------------------
// Traffic source
// ---------------------------------------------------------------------------

export const SOURCES = ['tiktok', 'instagram', 'facebook', 'whatsapp', 'google', 'direct', 'other'] as const
export type Source = (typeof SOURCES)[number]

const HINTS: Record<string, Source> = {
  tiktok: 'tiktok',
  tt: 'tiktok',
  instagram: 'instagram',
  ig: 'instagram',
  insta: 'instagram',
  facebook: 'facebook',
  fb: 'facebook',
  meta: 'facebook',
  whatsapp: 'whatsapp',
  wa: 'whatsapp',
  google: 'google',
  direct: 'direct',
}

/** `?src=tiktok`, `utm_source=ig`… → Source, or null when unknown / empty. */
export function sourceFromHint(hint: string | null | undefined): Source | null {
  if (!hint) return null
  const key = hint.trim().toLowerCase()
  return HINTS[key] ?? (key ? 'other' : null)
}

/** Referrer URL → Source. Empty or same-site referrer = direct. */
export function sourceFromReferrer(referrer: string | null | undefined, ownHost?: string): Source {
  if (!referrer) return 'direct'
  let host: string
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return 'direct'
  }
  if (ownHost && host === ownHost.toLowerCase().replace(/^www\./, '')) return 'direct'
  const is = (domain: string) => host === domain || host.endsWith(`.${domain}`)
  if (is('tiktok.com')) return 'tiktok'
  if (is('instagram.com')) return 'instagram'
  if (is('facebook.com') || is('fb.com') || is('fb.me') || is('messenger.com')) return 'facebook'
  if (is('wa.me') || is('whatsapp.com')) return 'whatsapp'
  if (/(^|\.)google\.[a-z.]{2,6}$/.test(host)) return 'google'
  return 'other'
}

/** Priority: `?src` (short links) > utm_source > referrer. */
export function resolveSource(input: { src?: string | null; utm_source?: string | null; referrer?: string | null; ownHost?: string }): Source {
  return sourceFromHint(input.src) ?? sourceFromHint(input.utm_source) ?? sourceFromReferrer(input.referrer, input.ownHost)
}

// ---------------------------------------------------------------------------
// Opening hours & test-drive slots
// ---------------------------------------------------------------------------

/** site_settings.hours: key 0 (Sunday) … 6 (Saturday); missing / null / [] = closed */
export type OpeningHours = Partial<Record<string, { open: string; close: string }[] | null>>
export type Slot = 'morning' | 'afternoon'

export const SLOT_WINDOWS: Record<Slot, { start: string; end: string }> = {
  morning: { start: '09:00', end: '12:00' },
  afternoon: { start: '13:00', end: '17:00' },
}
export const TEST_DRIVE_MAX_DAYS = 14

export function hoursConfigured(hours: OpeningHours | null | undefined): boolean {
  return !!hours && Object.values(hours).some((r) => Array.isArray(r) && r.length > 0)
}

const weekday = (isoDate: string) => String(new Date(`${isoDate}T12:00:00Z`).getUTCDay())

/** Slots offered on a date. Hours not configured yet → both slots (nothing to check against). */
export function availableSlots(hours: OpeningHours | null | undefined, isoDate: string): Slot[] {
  if (!hoursConfigured(hours)) return ['morning', 'afternoon']
  const ranges = hours![weekday(isoDate)] ?? []
  return (Object.keys(SLOT_WINDOWS) as Slot[]).filter((slot) => {
    const w = SLOT_WINDOWS[slot]
    return ranges.some((r) => r.open < w.end && r.close > w.start)
  })
}

/** "Today" in Algiers (UTC+1, no DST) as YYYY-MM-DD, plus an optional offset in days. */
export function algiersDate(now: Date, addDays = 0): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  if (!addDays) return today
  const d = new Date(`${today}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + addDays)
  return d.toISOString().slice(0, 10)
}

/** Bookable test-drive dates: tomorrow → +14 days, open days only. */
export function bookableDates(hours: OpeningHours | null | undefined, now: Date): string[] {
  const out: string[] = []
  for (let i = 1; i <= TEST_DRIVE_MAX_DAYS; i++) {
    const d = algiersDate(now, i)
    if (availableSlots(hours, d).length) out.push(d)
  }
  return out
}

export type TestDriveCheck = 'ok' | 'date_out_of_range' | 'closed_day' | 'slot_unavailable'

export function checkTestDrive(hours: OpeningHours | null | undefined, isoDate: string, slot: Slot, now: Date): TestDriveCheck {
  if (isoDate < algiersDate(now, 1) || isoDate > algiersDate(now, TEST_DRIVE_MAX_DAYS)) return 'date_out_of_range'
  const slots = availableSlots(hours, isoDate)
  if (!slots.length) return 'closed_day'
  return slots.includes(slot) ? 'ok' : 'slot_unavailable'
}
