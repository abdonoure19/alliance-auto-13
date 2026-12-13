import { isAuthorizedInternalRequest, serviceClient, telegramBotToken } from '../_shared/env.ts'
import { json } from '../_shared/http.ts'
import { runScheduledSummary } from '../_shared/telegram-alerts.ts'
import { createTelegramApi } from '../_shared/telegram-api.ts'
import { createSupabaseTelegramDb } from '../_shared/telegram-db.ts'

const db = serviceClient()

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  if (!isAuthorizedInternalRequest(req)) return json({ error: 'unauthorized' }, 401)

  const token = telegramBotToken()
  if (!token) return json({ ok: true, sent: 0, skipped: 'telegram_not_configured' })

  const res = await runScheduledSummary('weekly', db, createSupabaseTelegramDb(db), createTelegramApi(token))
  return json({ ok: true, ...res })
})
