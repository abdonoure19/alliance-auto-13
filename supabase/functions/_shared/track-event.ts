import { clientIp, corsHeaders, hashKey, json, logError, readJson } from './http.ts'
import { resolveSource } from './rules.ts'
import { eventSchema, MAX_EVENTS_PER_BATCH } from './schemas.ts'

export interface TrackEventDeps {
  rpc: <T>(fn: string, args: Record<string, unknown>) => Promise<T>
  secret: string
  allowedOrigins?: string[]
  siteHost?: string
}

/** Batches per hashed IP: generous, a visitor sends one batch every few seconds at most. */
export const EVENT_LIMIT = { max: 60, windowSeconds: 600 } as const

/** Keeps origin + path only: query strings may carry personal data. */
function stripQuery(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const u = new URL(url)
    return `${u.origin}${u.pathname}`
  } catch {
    return undefined
  }
}

/**
 * track-event: batch of analytics events (zod per event, invalid ones dropped),
 * light rate limit per hashed IP, insert with the service role. No personal data.
 */
export async function handleTrackEvent(req: Request, deps: TrackEventDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const body = await readJson(req, 32_768)
    const list = Array.isArray(body) ? body : (body as { events?: unknown } | undefined)?.events
    if (!Array.isArray(list) || !list.length || list.length > MAX_EVENTS_PER_BATCH) return json({ error: 'invalid' }, 400, cors)

    const allowed = await deps.rpc<boolean>('check_rate_limit', {
      p_bucket: 'events_ip',
      p_key_hash: await hashKey(deps.secret, `ip:${clientIp(req)}`),
      p_max: EVENT_LIMIT.max,
      p_window_seconds: EVENT_LIMIT.windowSeconds,
    })
    if (!allowed) return json({ error: 'rate_limited' }, 429, { ...cors, 'Retry-After': '60' })

    const events = list.flatMap((raw) => {
      const r = eventSchema.safeParse(raw)
      if (!r.success) return []
      const e = r.data
      const referrer = stripQuery(e.referrer)
      return [
        {
          ...e,
          path: e.path?.split('?')[0],
          referrer: referrer ?? null,
          source: resolveSource({ src: e.source, referrer, ownHost: deps.siteHost }),
          props: e.props ?? {},
        },
      ]
    })
    if (!events.length) return json({ error: 'invalid' }, 400, cors)

    const recorded = await deps.rpc<number>('record_events', { p_events: events })
    return json({ ok: true, recorded, dropped: list.length - events.length }, 200, cors)
  } catch (e) {
    logError('track-event', e instanceof Error ? e.message.slice(0, 60) : 'unknown')
    return json({ error: 'server' }, 500, cors)
  }
}
