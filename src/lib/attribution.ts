const KEY = 'aa13:attribution'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const

export interface Attribution {
  src?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_content?: string
  utm_term?: string
  landing?: string
}

/**
 * Remembers the traffic source (?src=tiktok from short links, UTM tags) for the session, so that
 * leads and analytics events (phase 4) can carry it. No personal data. First touch wins.
 */
export function captureAttribution(params: URLSearchParams, landing: string) {
  const found: Attribution = {}
  const src = params.get('src')
  if (src) found.src = src.slice(0, 32)
  for (const k of UTM) {
    const v = params.get(k)
    if (v) found[k] = v.slice(0, 100)
  }
  if (!Object.keys(found).length) return
  try {
    if (sessionStorage.getItem(KEY)) return
    sessionStorage.setItem(KEY, JSON.stringify({ ...found, landing }))
  } catch {
    /* storage unavailable */
  }
}

export function readAttribution(): Attribution {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Attribution
  } catch {
    return {}
  }
}
