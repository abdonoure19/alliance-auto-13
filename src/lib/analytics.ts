import type { AnalyticsEvent } from '@shared/schemas.ts'

import { langFromPath } from '@/i18n/locale'
import { readAttribution } from '@/lib/attribution'
import { isSupabaseConfigured } from '@/lib/supabase'

export type EventName = AnalyticsEvent['event']
export type EventProps = Record<string, string | number | boolean>

const SID_KEY = 'aa13:sid'
const FLUSH_MS = 4000
const MAX_BATCH = 20

const ENDPOINT = `${(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')}/functions/v1/track-event`

let sid: string | null = null
let queue: AnalyticsEvent[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let listening = false
let lastKey = ''
let lastAt = 0

/** Random id for the visit (sessionStorage). Not linked to any person. */
export function sessionId(): string {
  if (sid) return sid
  try {
    sid = sessionStorage.getItem(SID_KEY)
    if (!sid) {
      sid = crypto.randomUUID()
      sessionStorage.setItem(SID_KEY, sid)
    }
  } catch {
    sid ??= crypto.randomUUID()
  }
  return sid
}

function device(): AnalyticsEvent['device'] {
  const w = window.innerWidth
  return w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop'
}

/**
 * Sends a JSON body without delaying navigation. `text/plain` keeps it a "simple" request
 * (no CORS preflight), so it also works with navigator.sendBeacon on page exit.
 */
export function postBeacon(url: string, body: unknown, beacon = false) {
  const data = JSON.stringify(body)
  if (beacon && typeof navigator.sendBeacon === 'function') {
    if (navigator.sendBeacon(url, new Blob([data], { type: 'text/plain' }))) return
  }
  void fetch(url, { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
}

/** Sends queued events in batches to the track-event Edge Function. */
export function flush(beacon = false) {
  if (timer) clearTimeout(timer)
  timer = null
  while (queue.length) {
    const batch = queue.splice(0, MAX_BATCH)
    if (isSupabaseConfigured) postBeacon(ENDPOINT, { events: batch }, beacon)
    else if (import.meta.env.DEV) console.debug('[analytics · simulation]', batch.map((e) => e.event).join(', '), batch)
  }
}

function listen() {
  if (listening) return
  listening = true
  const exit = () => flush(true)
  window.addEventListener('pagehide', exit)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && exit())
}

/**
 * Records an analytics event (no personal data: random session id, page, language, device,
 * source, vehicle). Batched every few seconds; `beacon` sends right away (outbound clicks).
 */
export function track(event: EventName, opts: { vehicleId?: string; props?: EventProps; beacon?: boolean } = {}) {
  if (typeof window === 'undefined') return
  // Same event on the same page and vehicle within a second = one event (StrictMode, double taps)
  const key = `${event}|${window.location.pathname}|${opts.vehicleId ?? ''}|${JSON.stringify(opts.props ?? {})}`
  const at = Date.now()
  if (key === lastKey && at - lastAt < 1000) return
  lastKey = key
  lastAt = at
  listen()
  const attribution = readAttribution()
  queue.push({
    event,
    session_id: sessionId(),
    occurred_at: new Date().toISOString(),
    path: window.location.pathname,
    language: langFromPath(window.location.pathname),
    device: device(),
    source: attribution.source,
    ...(attribution.referrer ? { referrer: attribution.referrer } : {}),
    ...(opts.vehicleId ? { vehicle_id: opts.vehicleId } : {}),
    ...(opts.props ? { props: opts.props } : {}),
  })
  if (opts.beacon || queue.length >= MAX_BATCH) flush(opts.beacon)
  else timer ??= setTimeout(() => flush(), FLUSH_MS)
}
