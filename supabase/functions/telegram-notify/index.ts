import { z } from 'zod'

import { isAuthorizedInternalRequest, serviceClient, siteUrl, telegramBotToken } from '../_shared/env.ts'
import { json, readJson } from '../_shared/http.ts'
import { dispatchNewLeadTelegramAlerts } from '../_shared/telegram-alerts.ts'
import { createTelegramApi } from '../_shared/telegram-api.ts'

const notifySchema = z.object({
  lead_id: z.string().uuid(),
  reference: z.string().trim().min(1).max(32),
  type: z.string().trim().min(1).max(32),
  source: z.string().trim().min(1).max(32),
  vehicle_reference: z.string().trim().max(32).optional().nullable(),
  vehicle_label: z.string().trim().max(160).optional().nullable(),
  customer_name: z.string().trim().max(120).optional().nullable(),
  customer_phone: z.string().trim().max(32).optional().nullable(),
})

const db = serviceClient()

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  if (!isAuthorizedInternalRequest(req)) return json({ error: 'unauthorized' }, 401)

  const token = telegramBotToken()
  if (!token) return json({ ok: true, sent: 0, skipped: 'telegram_not_configured' })

  const parsed = notifySchema.safeParse(await readJson(req))
  if (!parsed.success) return json({ error: 'invalid' }, 400)

  const p = parsed.data
  const res = await dispatchNewLeadTelegramAlerts(
    db,
    createTelegramApi(token),
    {
      leadId: p.lead_id,
      reference: p.reference,
      type: p.type,
      source: p.source,
      vehicleReference: p.vehicle_reference ?? null,
      vehicleLabel: p.vehicle_label ?? null,
      customerName: p.customer_name ?? null,
      customerPhone: p.customer_phone ?? null,
    },
    siteUrl(),
  )
  return json({ ok: true, ...res })
})
