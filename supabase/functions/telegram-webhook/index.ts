import { aiEnvConfig, serviceClient, telegramBotToken, telegramWebhookSecret } from '../_shared/env.ts'
import { createTelegramApi } from '../_shared/telegram-api.ts'
import { createSupabaseTelegramDb, findLinkedTelegramActor } from '../_shared/telegram-db.ts'
import { handleTelegramWebhook } from '../_shared/telegram-webhook.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleTelegramWebhook(req, {
    webhookSecret: telegramWebhookSecret(),
    api: createTelegramApi(telegramBotToken()),
    db: createSupabaseTelegramDb(db),
    ai: aiEnvConfig(),
    findLinkedActor: (tgUid) => findLinkedTelegramActor(db, tgUid),
    linkByCode: async (codeHash, tgUid, chatId) => {
      const { data, error } = await db.rpc('telegram_link_by_code', {
        p_code_hash: codeHash,
        p_telegram_user_id: tgUid,
        p_chat_id: chatId,
      })
      if (error || !data) return { ok: false, reason: 'server' }
      return data as { ok: boolean; user_id?: string; role?: 'owner' | 'admin' | 'sales'; language?: 'fr' | 'ar'; reason?: string }
    },
    setLanguage: async (userId, lang) => {
      await db.from('profiles').update({ language: lang }).eq('id', userId)
    },
    executePendingAction: async (actionId, tgUid) => {
      const { data, error } = await db.rpc('telegram_execute_pending_action', {
        p_action_id: actionId,
        p_telegram_user_id: tgUid,
      })
      if (error || !data) return { ok: false, reason: 'server' }
      return data as { ok: boolean; action?: string; reference?: string | null; reason?: string; language?: 'fr' | 'ar' }
    },
    cancelPendingAction: async (actionId, userId) => {
      const { data } = await db
        .from('telegram_pending_actions')
        .update({ consumed_at: new Date().toISOString() })
        .eq('id', actionId)
        .eq('user_id', userId)
        .is('consumed_at', null)
        .select('id')
      return Boolean(data?.length)
    },
  }),
)
