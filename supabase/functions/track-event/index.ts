// POST /functions/v1/track-event — public endpoint (verify_jwt = false), see _shared/track-event.ts
import { allowedOrigins, hashSecret, rpcWith, serviceClient, siteHost } from '../_shared/env.ts'
import { handleTrackEvent } from '../_shared/track-event.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleTrackEvent(req, {
    rpc: rpcWith(db),
    secret: hashSecret(),
    allowedOrigins: allowedOrigins(),
    siteHost: siteHost(),
  }),
)
