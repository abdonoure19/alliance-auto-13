import { z } from 'zod'

import { corsHeaders, json, logError, readJson } from './http.ts'
import { normalizeDzMobile } from './rules.ts'

export const STAFF_ROLES = ['owner', 'admin', 'sales', 'content'] as const
export type StaffRole = (typeof STAFF_ROLES)[number]

export const inviteUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  full_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().optional().nullable(),
  role: z.enum(STAFF_ROLES),
  language: z.enum(['fr', 'ar']).default('fr'),
})

export const setRoleSchema = z
  .object({
    user_id: z.string().uuid(),
    role: z.enum(STAFF_ROLES).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.is_active !== undefined, { message: 'missing_fields' })

export interface StaffDeps {
  getUser: (jwt: string) => Promise<{ id: string } | null>
  rpc: <T>(fn: string, args: Record<string, unknown>) => Promise<T>
  inviteUser?: (input: { email: string; full_name: string; language: 'fr' | 'ar'; role: StaffRole }) => Promise<{ id: string }>
  syncAuthRole?: (userId: string, role: StaffRole) => Promise<void>
  allowedOrigins?: string[]
}

function bearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : null
}

async function requireActor(
  req: Request,
  deps: StaffDeps,
  cors: Record<string, string>,
): Promise<{ error: Response } | { actorId: string; actorRole: 'owner' | 'admin' }> {
  const token = bearerToken(req)
  if (!token) return { error: json({ error: 'unauthorized' }, 401, cors) }
  const user = await deps.getUser(token)
  if (!user?.id) return { error: json({ error: 'unauthorized' }, 401, cors) }
  const role = await deps.rpc<StaffRole | null>('staff_actor_role', { p_actor: user.id })
  if (role !== 'owner' && role !== 'admin') return { error: json({ error: 'forbidden' }, 403, cors) }
  return { actorId: user.id, actorRole: role }
}

function mapStaffDbError(err: unknown): { code: string; status: number } {
  const msg = err instanceof Error ? err.message : ''
  for (const [key, status] of [
    ['owner_protected', 403],
    ['last_owner', 403],
    ['single_owner', 403],
    ['cannot_modify_self', 403],
    ['forbidden', 403],
    ['not_found', 404],
    ['invalid', 400],
  ] as const) {
    if (msg.includes(key)) return { code: key, status }
  }
  return { code: 'server', status: 500 }
}

/**
 * POST /functions/v1/invite-user
 * Owner or admin only. Invites via Supabase Auth and creates/updates the profile.
 * An admin can never invite an owner.
 */
export async function handleInviteUser(req: Request, deps: StaffDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const auth = await requireActor(req, deps, cors)
    if ('error' in auth) return auth.error

    const raw = await readJson(req)
    const parsed = inviteUserSchema.safeParse(raw)
    if (!parsed.success) {
      return json({ error: 'invalid', fields: parsed.error.issues.map((i) => String(i.path[0] ?? 'body')) }, 400, cors)
    }

    const data = parsed.data
    if (data.role === 'owner') {
      const code = auth.actorRole === 'owner' ? 'single_owner' : 'owner_protected'
      return json({ error: code }, 403, cors)
    }

    let phone: string | null = null
    if (data.phone && data.phone.trim() !== '') {
      phone = normalizeDzMobile(data.phone)
      if (!phone) return json({ error: 'invalid', fields: ['phone'] }, 400, cors)
    }

    if (!deps.inviteUser) return json({ error: 'server' }, 500, cors)
    const invited = await deps.inviteUser({
      email: data.email,
      full_name: data.full_name,
      language: data.language,
      role: data.role,
    })

    const profile = await deps.rpc<{ id: string; role: StaffRole; is_active: boolean }>('admin_register_invite', {
      p_actor: auth.actorId,
      p_user: invited.id,
      p_full_name: data.full_name,
      p_phone: phone,
      p_role: data.role,
      p_language: data.language,
    })

    return json({ ok: true, user: profile }, 200, cors)
  } catch (e) {
    const mapped = mapStaffDbError(e)
    logError('invite-user', mapped.code)
    return json({ error: mapped.code }, mapped.status, cors)
  }
}

/**
 * POST /functions/v1/set-role
 * Owner or admin only. Updates role or is_active with strict owner protection
 * and logs the change in activity_logs.
 */
export async function handleSetRole(req: Request, deps: StaffDeps): Promise<Response> {
  const cors = corsHeaders(req, deps.allowedOrigins)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors)

  try {
    const auth = await requireActor(req, deps, cors)
    if ('error' in auth) return auth.error

    const raw = await readJson(req)
    const parsed = setRoleSchema.safeParse(raw)
    if (!parsed.success) {
      return json({ error: 'invalid', fields: parsed.error.issues.map((i) => String(i.path[0] ?? 'body')) }, 400, cors)
    }

    const { user_id, role, is_active } = parsed.data
    const result = await deps.rpc<{ id: string; role: StaffRole; is_active: boolean; changed: boolean }>('admin_set_role', {
      p_actor: auth.actorId,
      p_target: user_id,
      p_role: role ?? null,
      p_is_active: is_active ?? null,
    })

    if (result.changed && role && deps.syncAuthRole) {
      await deps.syncAuthRole(user_id, result.role)
    }

    return json({ ok: true, user: result }, 200, cors)
  } catch (e) {
    const mapped = mapStaffDbError(e)
    logError('set-role', mapped.code)
    return json({ error: mapped.code }, mapped.status, cors)
  }
}
