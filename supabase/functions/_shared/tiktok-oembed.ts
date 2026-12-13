import { z } from 'zod'

import { corsHeaders, json, logError, readJson } from './http.ts'
import type { StaffRole } from './staff.ts'

const oembedInputSchema = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine((raw) => {
      try {
        const u = new URL(raw)
        if (u.protocol !== 'https:') return false
        const host = u.hostname.toLowerCase()
        return host === 'tiktok.com' || host.endsWith('.tiktok.com')
      } catch {
        return false
      }
    }, 'invalid_tiktok_url'),
})

export interface TiktokOembedResult {
  title: string | null
  thumbnail_url: string | null
  author_name: string | null
}

export interface TiktokOembedDeps {
  getUser: (jwt: string) => Promise<{ id: string } | null>
  getActorRole: (userId: string) => Promise<StaffRole | null>
  fetchImpl?: typeof fetch
  allowedOrigins?: string[]
}

function bearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : null
}

/**
 * POST /functions/v1/tiktok-oembed
 * Authenticated owner / admin / content only.
 * Resolves TikTok oEmbed server-side so the browser avoids CORS issues and never hits external APIs directly.
 */
export async function handleTiktokOembed(req: Request, deps: TiktokOembedDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const token = bearerToken(req)
    if (!token) return json({ error: 'unauthorized' }, 401, cors)

    const user = await deps.getUser(token)
    if (!user?.id) return json({ error: 'unauthorized' }, 401, cors)

    const role = await deps.getActorRole(user.id)
    if (role !== 'owner' && role !== 'admin' && role !== 'content') {
      return json({ error: 'forbidden' }, 403, cors)
    }

    const raw = await readJson(req)
    const parsed = oembedInputSchema.safeParse(raw)
    if (!parsed.success) return json({ error: 'invalid', fields: ['url'] }, 400, cors)

    const endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(parsed.data.url)}`
    const fetcher = deps.fetchImpl ?? fetch
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 6000)

    try {
      const res = await fetcher(endpoint, { signal: ctrl.signal, headers: { accept: 'application/json' } })
      if (!res.ok) return json({ error: 'oembed_unavailable' }, 502, cors)
      const data = (await res.json()) as Record<string, unknown>
      const result: TiktokOembedResult = {
        title: typeof data.title === 'string' && data.title.trim() ? data.title.trim().slice(0, 200) : null,
        thumbnail_url: typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://') ? data.thumbnail_url : null,
        author_name: typeof data.author_name === 'string' && data.author_name.trim() ? data.author_name.trim().slice(0, 120) : null,
      }
      return json({ ok: true, ...result }, 200, cors)
    } finally {
      clearTimeout(timer)
    }
  } catch (e) {
    logError('tiktok-oembed', e instanceof Error ? e.message.slice(0, 40) : 'unknown')
    return json({ error: 'oembed_unavailable' }, 502, cors)
  }
}
