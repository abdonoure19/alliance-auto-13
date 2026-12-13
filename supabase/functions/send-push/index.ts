import { allowedOrigins, queryActivePushSubscriptions, serviceClient, vapidConfig } from '../_shared/env.ts'
import { handleSendPush } from '../_shared/send-push.ts'
import type { StaffRole } from '../_shared/staff.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleSendPush(req, {
    getUser: async (jwt) => {
      const { data, error } = await db.auth.getUser(jwt)
      return error || !data.user ? null : { id: data.user.id }
    },
    getActorRole: async (userId) => {
      const { data, error } = await db.from('profiles').select('role, is_active').eq('id', userId).maybeSingle()
      if (error || !data?.is_active) return null
      return data.role as StaffRole
    },
    serviceRoleKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    vapid: vapidConfig(),
    listSubscriptions: (filter) => queryActivePushSubscriptions(db, filter),
    deleteSubscription: async (id) => {
      await db.from('push_subscriptions').delete().eq('id', id)
    },
    allowedOrigins: allowedOrigins(),
  }),
)
