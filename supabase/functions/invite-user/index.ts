// POST /functions/v1/invite-user — staff invitation (owner/admin only), see _shared/staff.ts
import { allowedOrigins, rpcWith, serviceClient } from '../_shared/env.ts'
import { handleInviteUser, type StaffRole } from '../_shared/staff.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleInviteUser(req, {
    getUser: async (jwt) => {
      const { data, error } = await db.auth.getUser(jwt)
      if (error || !data.user) return null
      return { id: data.user.id }
    },
    rpc: rpcWith(db),
    inviteUser: async ({ email, full_name, language, role }: { email: string; full_name: string; language: 'fr' | 'ar'; role: StaffRole }) => {
      const siteUrl = Deno.env.get('SITE_URL')?.replace(/\/$/, '')
      const redirectTo = siteUrl ? `${siteUrl}/admin` : undefined
      const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
        data: { full_name, language },
        redirectTo,
      })
      if (error || !data.user) throw new Error('invite_failed')
      await db.auth.admin.updateUserById(data.user.id, { app_metadata: { role } })
      return { id: data.user.id }
    },
    allowedOrigins: allowedOrigins(),
  }),
)
