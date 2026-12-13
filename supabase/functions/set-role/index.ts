// POST /functions/v1/set-role — staff role/active toggle (owner/admin only), see _shared/staff.ts
import { allowedOrigins, rpcWith, serviceClient } from '../_shared/env.ts'
import { handleSetRole, type StaffRole } from '../_shared/staff.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleSetRole(req, {
    getUser: async (jwt) => {
      const { data, error } = await db.auth.getUser(jwt)
      if (error || !data.user) return null
      return { id: data.user.id }
    },
    rpc: rpcWith(db),
    syncAuthRole: async (userId: string, role: StaffRole) => {
      await db.auth.admin.updateUserById(userId, { app_metadata: { role } })
    },
    allowedOrigins: allowedOrigins(),
  }),
)
