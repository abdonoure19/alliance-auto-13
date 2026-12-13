import type { Lang, OpeningHours } from '@/types/database'

export interface HoursRow {
  /** e.g. "Samedi – Mercredi" or "Jeudi" */
  days: string
  /** e.g. ["09:00–12:30", "14:00–18:00"], empty = closed */
  ranges: string[]
}

// Algerian week starts on Saturday.
const WEEK = ['6', '0', '1', '2', '3', '4', '5'] as const

/** True when at least one day has opening ranges. */
export function hasHours(hours: OpeningHours | null | undefined): boolean {
  return !!hours && Object.values(hours).some((r) => Array.isArray(r) && r.length > 0)
}

/** Groups consecutive days sharing the same ranges (Saturday first). Days without data = closed. */
export function groupHours(hours: OpeningHours, lang: Lang): HoursRow[] {
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { weekday: 'long' })
  // 2024-01-07 is a Sunday → day index 0
  const dayName = (d: string) => {
    const name = fmt.format(new Date(Date.UTC(2024, 0, 7 + Number(d), 12)))
    return lang === 'fr' ? name.charAt(0).toUpperCase() + name.slice(1) : name
  }
  const key = (d: string) => (hours[d as keyof OpeningHours] ?? []).map((r) => `${r.open}–${r.close}`)
  const rows: { from: string; to: string; ranges: string[] }[] = []
  for (const d of WEEK) {
    const ranges = key(d)
    const last = rows.at(-1)
    if (last && last.ranges.join() === ranges.join()) last.to = d
    else rows.push({ from: d, to: d, ranges })
  }
  return rows.map((r) => ({
    days: r.from === r.to ? dayName(r.from) : `${dayName(r.from)} – ${dayName(r.to)}`,
    ranges: r.ranges,
  }))
}
