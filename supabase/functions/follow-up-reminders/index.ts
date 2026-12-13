import { isAuthorizedInternalRequest, serviceClient, siteUrl, telegramBotToken } from '../_shared/env.ts'
import { json } from '../_shared/http.ts'
import { runFollowUpReminders } from '../_shared/telegram-alerts.ts'
import { createTelegramApi } from '../_shared/telegram-api.ts'

const db = serviceClient()

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  if (!isAuthorizedInternalRequest(req)) return json({ error: 'unauthorized' }, 401)

  const token = telegramBotToken()
  if (!token) return json({ ok: true, reminded: 0, skipped: 'telegram_not_configured' })

  const res = await runFollowUpReminders(db, createTelegramApi(token), siteUrl())
  return json({ ok: true, ...res })
})
