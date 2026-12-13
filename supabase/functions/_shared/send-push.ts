import { z } from 'zod'

import { corsHeaders, json, logError, readJson } from './http.ts'
import type { StaffRole } from './staff.ts'
import { deliverWebPush, type PushMessagePayload, type StoredPushSubscription, type VapidConfig } from './web-push.ts'

export const SendPushSchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(280),
  url: z
    .string()
    .trim()
    .refine((v) => v.startsWith('/admin'), 'url_must_be_admin')
    .optional(),
  tag: z.string().trim().max(80).optional(),
  user_ids: z.array(z.string().uuid()).max(100).optional(),
  roles: z.array(z.enum(['owner', 'admin', 'sales', 'content'])).optional(),
  event: z.enum(['new_lead', 'follow_up', 'daily_summary']).optional(),
})

export type SendPushInput = z.infer<typeof SendPushSchema>

export interface SendPushDeps {
  getUser: (jwt: string) => Promise<{ id: string } | null>
  getActorRole: (userId: string) => Promise<StaffRole | null>
  serviceRoleKey?: string
  vapid: Partial<VapidConfig>
  listSubscriptions: (filter: {
    user_ids?: string[]
    roles?: StaffRole[]
    event?: 'new_lead' | 'follow_up' | 'daily_summary'
  }) => Promise<StoredPushSubscription[]>
  deleteSubscription: (id: string) => Promise<void>
  fetchImpl?: typeof fetch
  allowedOrigins?: string[]
}

function bearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : null
}

/**
 * Dispatches signed VAPID Web Push messages to matching active subscriptions and prunes 410/404 endpoints.
 */
export async function dispatchPushNotifications(
  input: SendPushInput,
  deps: Pick<SendPushDeps, 'vapid' | 'listSubscriptions' | 'deleteSubscription' | 'fetchImpl'>,
): Promise<{ sent: number; removed: number; failed: number; skipped?: string }> {
  if (!deps.vapid.publicKey || !deps.vapid.privateKey) {
    return { sent: 0, removed: 0, failed: 0, skipped: 'vapid_not_configured' }
  }

  const vapid: VapidConfig = {
    publicKey: deps.vapid.publicKey,
    privateKey: deps.vapid.privateKey,
    subject: deps.vapid.subject,
  }

  const subs = await deps.listSubscriptions({
    user_ids: input.user_ids,
    roles: input.roles,
    event: input.event,
  })
  if (subs.length === 0) {
    return { sent: 0, removed: 0, failed: 0 }
  }

  const payload: PushMessagePayload = {
    title: input.title,
    body: input.body,
    url: input.url ?? '/admin',
    tag: input.tag ?? 'aa13-alert',
  }

  let sent = 0
  let removed = 0
  let failed = 0

  await Promise.all(
    subs.map(async (sub) => {
      try {
        const res = await deliverWebPush(sub, payload, vapid, deps.fetchImpl)
        if (res.expired) {
          await deps.deleteSubscription(sub.id)
          removed++
        } else if (res.status >= 200 && res.status < 300) {
          sent++
        } else {
          failed++
        }
      } catch {
        failed++
      }
    }),
  )

  return { sent, removed, failed }
}

/**
 * POST /functions/v1/send-push
 * Authorized: internal service_role bearer OR authenticated owner/admin JWT.
 */
export async function handleSendPush(req: Request, deps: SendPushDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const token = bearerToken(req)
    if (!token) return json({ error: 'unauthorized' }, 401, cors)

    const isServiceCaller = Boolean(deps.serviceRoleKey && token === deps.serviceRoleKey)
    if (!isServiceCaller) {
      const user = await deps.getUser(token)
      if (!user?.id) return json({ error: 'unauthorized' }, 401, cors)
      const role = await deps.getActorRole(user.id)
      if (role !== 'owner' && role !== 'admin') {
        return json({ error: 'forbidden' }, 403, cors)
      }
    }

    const raw = await readJson(req)
    const parsed = SendPushSchema.safeParse(raw)
    if (!parsed.success) {
      return json({ error: 'invalid', fields: parsed.error.issues.map((i) => i.path.join('.')) }, 400, cors)
    }

    const result = await dispatchPushNotifications(parsed.data, deps)
    return json({ ok: true, ...result }, 200, cors)
  } catch (e) {
    logError('send-push', e instanceof Error ? e.message.slice(0, 60) : 'unknown')
    return json({ error: 'server' }, 500, cors)
  }
}
