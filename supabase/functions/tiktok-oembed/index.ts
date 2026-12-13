// POST /functions/v1/tiktok-oembed — server-side TikTok oEmbed proxy (owner/admin/content)
import { allowedOrigins, rpcWith, serviceClient } from '../_shared/env.ts'
import type { StaffRole } from '../_shared/staff.ts'
import { handleTiktokOembed } from '../_shared/tiktok-oembed.ts'

const db = serviceClient()
const rpc = rpcWith(db)

Deno.serve((req) =>
  handleTiktokOembed(req, {
    getUser: async (jwt) => {
      const { data, error } = await db.auth.getUser(jwt)
      if (error || !data.user) return null
      return { id: data.user.id }
    },
    getActorRole: (userId) => rpc<StaffRole | null>('staff_actor_role', { p_actor: userId }),
    allowedOrigins: allowedOrigins(),
  }),
)
