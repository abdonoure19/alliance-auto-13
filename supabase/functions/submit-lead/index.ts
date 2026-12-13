// POST /functions/v1/submit-lead — public endpoint (verify_jwt = false), see _shared/submit-lead.ts
import { allowedOrigins, hashSecret, leadAlertChannels, rpcWith, serviceClient, siteHost, waitUntil } from '../_shared/env.ts'
import { handleSubmitLead } from '../_shared/submit-lead.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleSubmitLead(req, {
    rpc: rpcWith(db),
    getHours: async () => {
      const { data, error } = await db.from('site_settings').select('hours').eq('id', 1).maybeSingle()
      if (error) throw new Error('settings_unavailable')
      return (data?.hours ?? {}) as Record<string, { open: string; close: string }[]>
    },
    secret: hashSecret(),
    allowedOrigins: allowedOrigins(),
    siteHost: siteHost(),
    alerts: leadAlertChannels(db),
    waitUntil,
  }),
)
