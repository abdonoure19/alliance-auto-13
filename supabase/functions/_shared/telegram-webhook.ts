import { z } from 'zod'

import { json, logError, readJson } from './http.ts'
import { type AiConfig, runTelegramAiAssistant } from './telegram-ai.ts'
import { algiersTimeContext, formatDateDdMm, formatNum, sha256Hex, type TelegramApiClient } from './telegram-api.ts'
import {
  canWriteViaTelegram,
  renderPeriodSummary,
  type TelegramActor,
  type TelegramBotDb,
  type TelegramBotRole,
} from './telegram-tools.ts'

const telegramUserSchema = z.object({
  id: z.number().int().positive(),
  is_bot: z.boolean().optional(),
  language_code: z.string().optional(),
})

const telegramChatSchema = z.object({
  id: z.number().int(),
  type: z.string(),
})

const telegramUpdateSchema = z.object({
  update_id: z.number().int().optional(),
  message: z
    .object({
      message_id: z.number().int(),
      from: telegramUserSchema.optional(),
      chat: telegramChatSchema,
      text: z.string().optional(),
    })
    .optional(),
  callback_query: z
    .object({
      id: z.string(),
      from: telegramUserSchema,
      data: z.string().optional(),
      message: z
        .object({
          message_id: z.number().int(),
          chat: telegramChatSchema,
        })
        .optional(),
    })
    .optional(),
})

export interface TelegramWebhookDeps {
  webhookSecret: string | undefined
  api: TelegramApiClient
  db: TelegramBotDb
  ai: AiConfig
  findLinkedActor: (telegramUserId: number, chatId: number) => Promise<TelegramActor | null>
  linkByCode: (
    codeHash: string,
    telegramUserId: number,
    chatId: number,
  ) => Promise<{ ok: boolean; user_id?: string; role?: TelegramBotRole; language?: 'fr' | 'ar'; reason?: string }>
  setLanguage: (userId: string, lang: 'fr' | 'ar') => Promise<void>
  executePendingAction: (
    actionId: string,
    telegramUserId: number,
  ) => Promise<{ ok: boolean; action?: string; reference?: string | null; reason?: string; language?: 'fr' | 'ar' }>
  cancelPendingAction: (actionId: string, userId: string) => Promise<boolean>
  now?: () => Date
}

function unlinkedNeutralMessage(langHint?: string): string {
  if (langHint?.toLowerCase().startsWith('ar')) {
    return 'هذا الحساب غير مخوّل. اربط حسابك من إعدادات لوحة التحكم.'
  }
  return "Ce compte Telegram n'est pas autorisé. Liez votre compte depuis les réglages de l'application admin."
}

function helpMessage(actor: TelegramActor): string {
  if (actor.language === 'ar') {
    const base = [
      'أوامر ALLIANCE AUTO 13:',
      '/stats — حالة المخزون والطلبات',
      '/demandes — الطلبات المفتوحة والمتابعات',
      '/resume — ملخص اليوم',
      '/langue fr — التبديل إلى الفرنسية',
      '',
      'أمثلة:',
      '• «كم عدد السيارات المتاحة؟»',
      '• «أفضل 3 سيارات مشاهدة هذا الأسبوع»',
    ]
    if (canWriteViaTelegram(actor.role)) {
      base.push('• «أضف ملاحظة لطلب كريم: الاتصال يوم السبت»')
    }
    return base.join('\n')
  }

  const base = [
    'Commandes ALLIANCE AUTO 13 :',
    '/stats — Synthèse stock et demandes',
    '/demandes — Demandes ouvertes et relances',
    '/resume — Résumé de la journée',
    '/langue ar — Passer en arabe',
    '',
    'Exemples :',
    '• « Combien de voitures disponibles ? »',
    '• « Top 3 véhicules vus cette semaine »',
  ]
  if (canWriteViaTelegram(actor.role)) {
    base.push('• « Ajoute une note à la demande de Karim : rappeler samedi »')
  }
  return base.join('\n')
}

async function handleSlashCommand(
  cmdRaw: string,
  actor: TelegramActor,
  deps: TelegramWebhookDeps,
  now: Date,
): Promise<string> {
  const [cmdWord, arg = ''] = cmdRaw.trim().split(/\s+/, 2)
  const cmd = cmdWord.toLowerCase().split('@')[0]
  const ctx = algiersTimeContext(now)

  if (cmd === '/start' || cmd === '/aide' || cmd === '/help') {
    return helpMessage(actor)
  }

  if (cmd === '/langue' || cmd === '/lang') {
    const next = arg.toLowerCase()
    if (next !== 'fr' && next !== 'ar') {
      return actor.language === 'ar' ? 'استخدم: /langue fr أو /langue ar' : 'Utilisez : /langue fr ou /langue ar'
    }
    await deps.setLanguage(actor.userId, next)
    return next === 'ar' ? 'تم تغيير لغة البوت إلى العربية.' : 'Langue du bot passée en français.'
  }

  if (cmd === '/stats' || cmd === '/resume') {
    const [avail, resv, sold, stats, top] = await Promise.all([
      deps.db.countVehicles({ status: 'available' }),
      deps.db.countVehicles({ status: 'reserved' }),
      deps.db.countVehicles({ status: 'sold' }),
      deps.db.leadStats(actor, ctx.dayStartIso),
      deps.db.topVehicles('views', ctx.sevenDaysAgoIso, 3),
    ])
    return renderPeriodSummary('du jour', 'اليوم', actor, {
      avail,
      resv,
      sold,
      totalLeads: stats.total,
      consignmentIntake: stats.consignment_intake ?? 0,
      uncontacted: stats.uncontacted,
      due: stats.follow_up_due,
      salesDzd: stats.declared_sales_dzd,
      top,
    })
  }

  if (cmd === '/demandes') {
    const [openLeads, overdue] = await Promise.all([
      deps.db.searchLeads(actor, { limit: 6 }),
      deps.db.searchLeads(actor, { only_overdue: true, limit: 5 }),
    ])
    const isAr = actor.language === 'ar'
    if (openLeads.length === 0) {
      return isAr ? 'لا توجد طلبات مسجلة في نطاقك.' : 'Aucune demande enregistrée dans votre périmètre.'
    }
    const header = isAr
      ? `📋 أحدث الطلبات (${formatNum(openLeads.length)}) · متابعات مستحقة (${formatNum(overdue.length)})`
      : `📋 Demandes récentes (${formatNum(openLeads.length)}) · Relances dues (${formatNum(overdue.length)})`
    const intakeTag = isAr ? '[إيداع للبيع] ' : '[Dépôt-vente] '
    const rows = openLeads.map(
      (l) =>
        `• ${l.type === 'consignment_intake' ? intakeTag : ''}${l.reference} · ${l.customer_name ?? '-'} (${l.vehicle_reference ?? l.vehicle_label ?? '-'}) — ${l.status} · ${formatDateDdMm(l.created_at, now)}`,
    )
    return [header, ...rows].join('\n')
  }

  return helpMessage(actor)
}

function timingSafeMatch(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

/**
 * POST /functions/v1/telegram-webhook
 * Verifies X-Telegram-Bot-Api-Secret-Token strictly, validates updates via Zod,
 * restricts access to linked active staff (owner/admin/sales), enforces 5-min button confirmation on writes.
 */
export async function handleTelegramWebhook(req: Request, deps: TelegramWebhookDeps): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const headerSecret = req.headers.get('x-telegram-bot-api-secret-token')?.trim() ?? ''
  const expectedSecret = deps.webhookSecret?.trim() ?? ''
  if (!expectedSecret || !timingSafeMatch(headerSecret, expectedSecret)) {
    return json({ error: 'unauthorized' }, 401)
  }

  try {
    const raw = await readJson(req)
    const parsed = telegramUpdateSchema.safeParse(raw)
    if (!parsed.success) {
      return json({ error: 'invalid_update' }, 400)
    }

    const update = parsed.data
    const now = deps.now?.() ?? new Date()

    // 1. Inline Callback Queries (Confirm / Cancel / Lead ambiguity picker)
    if (update.callback_query) {
      const cb = update.callback_query
      const tgUid = cb.from.id
      const chatId = cb.message?.chat.id ?? tgUid
      const actor = await deps.findLinkedActor(tgUid, chatId)

      if (!actor) {
        await deps.api.answerCallbackQuery(cb.id, unlinkedNeutralMessage(cb.from.language_code))
        return json({ ok: true })
      }

      const data = cb.data ?? ''
      if (data.startsWith('confirm:')) {
        const actionId = data.slice('confirm:'.length)
        const res = await deps.executePendingAction(actionId, tgUid)
        const isAr = (res.language ?? actor.language) === 'ar'
        let text: string
        if (res.ok) {
          text = isAr
            ? `✅ تم تنفيذ الإجراء بنجاح (${res.reference ?? ''}).`.trim()
            : `✅ Action confirmée et enregistrée (${res.reference ?? ''}).`.trim()
        } else if (res.reason === 'expired') {
          text = isAr ? '⏱️ انتهت صلاحية هذا الطلب (أكثر من 5 دقائق).' : '⏱️ Demande expirée (> 5 min). Aucune modification.'
        } else {
          text = isAr ? '⚠️ تعذر تنفيذ الإجراء.' : '⚠️ Action impossible ou déjà traitée.'
        }
        await deps.api.answerCallbackQuery(cb.id)
        if (cb.message) {
          await deps.api.editMessageText(cb.message.chat.id, cb.message.message_id, text)
        } else {
          await deps.api.sendMessage(chatId, text)
        }
        return json({ ok: true })
      }

      if (data.startsWith('cancel:')) {
        const actionId = data.slice('cancel:'.length)
        await deps.cancelPendingAction(actionId, actor.userId)
        const text = actor.language === 'ar' ? '❌ تم إلغاء الإجراء.' : '❌ Action annulée.'
        await deps.api.answerCallbackQuery(cb.id)
        if (cb.message) {
          await deps.api.editMessageText(cb.message.chat.id, cb.message.message_id, text)
        }
        return json({ ok: true })
      }

      if (data.startsWith('lead:')) {
        const leadId = data.slice('lead:'.length)
        const lead = await deps.db.getLead(actor, leadId)
        await deps.api.answerCallbackQuery(cb.id)
        const msgText = lead
          ? `${lead.reference} · ${lead.customer_name ?? '-'} (${lead.customer_phone ?? '-'})\n${lead.vehicle_label ?? '-'} — ${lead.status} (${lead.source})`
          : actor.language === 'ar'
            ? 'الطلب غير متاح.'
            : 'Dossier introuvable.'
        await deps.api.sendMessage(chatId, msgText)
        return json({ ok: true })
      }

      await deps.api.answerCallbackQuery(cb.id)
      return json({ ok: true })
    }

    // 2. Incoming Text Messages
    const msg = update.message
    if (!msg?.from || msg.from.is_bot) {
      return json({ ok: true })
    }

    const text = (msg.text ?? '').trim()
    const tgUid = msg.from.id
    const chatId = msg.chat.id

    // Exception: /lier <6 digits> for unlinked accounts
    const linkMatch = text.match(/^\/lier(?:@[a-z0-9_]+)?\s+(\d{6})$/i)
    if (linkMatch) {
      const codeHash = await sha256Hex(linkMatch[1])
      const linkRes = await deps.linkByCode(codeHash, tgUid, chatId)
      if (!linkRes.ok) {
        await deps.api.sendMessage(
          chatId,
          msg.from.language_code?.startsWith('ar')
            ? 'الرمز غير صالح أو منتهي الصلاحية. أنشئ رمزًا جديدًا من الإعدادات.'
            : 'Code invalide ou expiré. Générez un nouveau code dans les réglages admin.',
        )
        return json({ ok: true })
      }
      const confirm =
        linkRes.language === 'ar'
          ? `✅ تم ربط حسابك بنجاح (${linkRes.role}). أرسل /aide لعرض الأوامر.`
          : `✅ Compte lié avec succès (${linkRes.role}). Envoyez /aide pour voir les commandes.`
      await deps.api.sendMessage(chatId, confirm)
      return json({ ok: true })
    }

    const actor = await deps.findLinkedActor(tgUid, chatId)
    if (!actor) {
      // Strictly neutral message and zero dealership data
      await deps.api.sendMessage(chatId, unlinkedNeutralMessage(msg.from.language_code))
      return json({ ok: true })
    }

    if (!text) {
      await deps.api.sendMessage(chatId, helpMessage(actor))
      return json({ ok: true })
    }

    if (text.startsWith('/')) {
      const reply = await handleSlashCommand(text, actor, deps, now)
      await deps.api.sendMessage(chatId, reply)
      return json({ ok: true })
    }

    const aiReply = await runTelegramAiAssistant(text, actor, deps.db, deps.ai, now)
    await deps.api.sendMessage(chatId, aiReply.text, aiReply.replyMarkup)
    return json({ ok: true })
  } catch (e) {
    logError('telegram-webhook', e instanceof Error ? e.message.slice(0, 60) : 'unknown')
    return json({ error: 'server' }, 500)
  }
}
