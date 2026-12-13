// HTTP helpers for the public Edge Functions (CORS, JSON, body size, client IP).

const ALLOWED_HEADERS = 'authorization, x-client-info, apikey, content-type'

/** CORS headers. `allowed` empty → any origin (local dev); otherwise only listed origins. */
export function corsHeaders(req: Request, allowed: string[] = []): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  const allowOrigin = !allowed.length ? '*' : allowed.includes(origin) ? origin : allowed[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

/**
 * Reads a JSON body whatever its content type: navigator.sendBeacon posts text/plain,
 * which avoids a CORS preflight on page exit. Returns undefined when too big or invalid.
 */
export async function readJson(req: Request, maxBytes = 16_384): Promise<unknown> {
  const text = await req.text()
  if (!text || text.length > maxBytes) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Client IP as seen by the Supabase gateway (first X-Forwarded-For hop). Never stored or logged. */
export function clientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  return (xff?.split(',')[0] ?? req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown').trim()
}

/** Salted SHA-256 (HMAC) — rate-limit keys never contain a raw IP or phone number. */
export async function hashKey(secret: string, value: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(value))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Error logs carry a code only: never a name, phone, email or IP. */
export function logError(fn: string, code: string) {
  console.error(JSON.stringify({ fn, code }))
}
