import { resolveSource, type Source } from '@shared/rules.ts'

const KEY = 'aa13:attribution'
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const
type UtmKey = (typeof UTM_KEYS)[number]

export interface Attribution {
  /** Resolved channel: tiktok, instagram, facebook, whatsapp, google, direct or other */
  source: Source
  /** ?src from short links (/v/AA13-0042?src=tiktok) */
  src?: string
  utm?: Partial<Record<UtmKey, string>>
  /** External referrer, origin + path only (query strings may carry personal data) */
  referrer?: string
  /** First page of the session */
  landing: string
}

let memory: Attribution | null = null

function cleanReferrer(ref: string): string | undefined {
  if (!ref) return undefined
  try {
    const u = new URL(ref)
    if (u.hostname === window.location.hostname) return undefined
    return `${u.origin}${u.pathname}`
  } catch {
    return undefined
  }
}

/**
 * First touch of the session: `?src`, UTM tags and the external referrer, mapped to a source
 * (tiktok.com → tiktok, l.facebook.com → facebook, google.* → google, none → direct…).
 * Kept in sessionStorage for the whole visit; attached to every lead and analytics event.
 * No personal data.
 */
export function captureAttribution(params: URLSearchParams, landing: string) {
  if (readStored()) return
  const src = params.get('src')?.trim().slice(0, 32) || undefined
  const utm: Attribution['utm'] = {}
  for (const k of UTM_KEYS) {
    const v = params.get(k)?.trim()
    if (v) utm[k] = v.slice(0, 100)
  }
  const referrer = cleanReferrer(document.referrer)
  const attribution: Attribution = {
    source: resolveSource({ src, utm_source: utm.utm_source, referrer }),
    ...(src ? { src } : {}),
    ...(Object.keys(utm).length ? { utm } : {}),
    ...(referrer ? { referrer } : {}),
    landing,
  }
  memory = attribution
  try {
    sessionStorage.setItem(KEY, JSON.stringify(attribution))
  } catch {
    /* storage unavailable: kept in memory for this page */
  }
}

function readStored(): Attribution | null {
  if (memory) return memory
  try {
    const raw = sessionStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<Attribution>) : null
    // Older shape (phase 2) had no resolved source: ignore it, it is re-captured
    memory = parsed?.source ? (parsed as Attribution) : null
  } catch {
    memory = null
  }
  return memory
}

export function readAttribution(): Attribution {
  return readStored() ?? { source: 'direct', landing: window.location.pathname }
}
