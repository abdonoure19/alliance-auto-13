import { algiersTimeContext, type TelegramReplyMarkup } from './telegram-api.ts'
import {
  executeTelegramTool,
  getToolDefinitions,
  type PendingToolCapture,
  type TelegramActor,
  type TelegramBotDb,
} from './telegram-tools.ts'

export interface AiConfig {
  apiKey?: string
  apiUrl?: string
  model?: string
  fetchImpl?: typeof fetch
}

export interface AiReply {
  text: string
  replyMarkup?: TelegramReplyMarkup
}

function detectReplyLang(question: string, profileLang: 'fr' | 'ar'): 'fr' | 'ar' {
  if (/[\u0600-\u06FF]/.test(question)) return 'ar'
  return profileLang
}

export function slashFallbackText(lang: 'fr' | 'ar'): string {
  if (lang === 'ar') {
    return [
      'المساعد الذكي غير متاح حاليًا. يمكنك استخدام الأوامر السريعة:',
      '/stats — حالة المخزون والطلبات',
      '/demandes — الطلبات المفتوحة والمتابعات',
      '/resume — ملخص اليوم',
      '/langue fr — التبديل إلى الفرنسية',
      '/aide — قائمة الأوامر',
    ].join('\n')
  }
  return [
    "L'assistant IA est momentanément indisponible. Commandes disponibles :",
    '/stats — Synthèse stock et demandes',
    '/demandes — Demandes ouvertes et relances',
    '/resume — Résumé de la journée',
    '/langue ar — Passer en arabe',
    '/aide — Aide et exemples',
  ].join('\n')
}

function buildPendingKeyboard(pendingId: string, lang: 'fr' | 'ar'): TelegramReplyMarkup {
  return {
    inline_keyboard: [
      [
        { text: lang === 'ar' ? '✅ تأكيد' : '✅ Confirmer', callback_data: `confirm:${pendingId}` },
        { text: lang === 'ar' ? '❌ إلغاء' : '❌ Annuler', callback_data: `cancel:${pendingId}` },
      ],
    ],
  }
}

function buildAmbiguousLeadKeyboard(
  leads: { id: string; reference: string; customer_name: string | null; vehicle_label: string | null }[],
): TelegramReplyMarkup {
  return {
    inline_keyboard: leads.slice(0, 5).map((l) => [
      {
        text: `${l.reference} · ${l.customer_name ?? ''} ${l.vehicle_label ? `(${l.vehicle_label})` : ''}`.slice(0, 60),
        callback_data: `lead:${l.id}`,
      },
    ]),
  }
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string | null
  tool_call_id?: string
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[]
}

export async function runTelegramAiAssistant(
  question: string,
  actor: TelegramActor,
  db: TelegramBotDb,
  ai: AiConfig,
  now = new Date(),
): Promise<AiReply> {
  const replyLang = detectReplyLang(question, actor.language)

  if (!ai.apiKey) {
    return { text: slashFallbackText(replyLang) }
  }

  const timeCtx = algiersTimeContext(now)
  const systemPrompt = [
    'You are the private Telegram assistant for ALLIANCE AUTO 13 (car dealership, Algeria).',
    `Caller role: ${actor.role}. Profile language: ${actor.language}. Reply in ${replyLang === 'ar' ? 'Modern Standard Arabic' : 'French'}.`,
    `Current date/time in Africa/Algiers: ${timeCtx.ymd} ${timeCtx.time} (${timeCtx.ddmm}).`,
    'Rules:',
    '- Figures FIRST, concise, no fluff, no greetings.',
    '- Dates formatted dd/mm. Amounts formatted as "7 850 000 DA (785 millions)" in FR or "7 850 000 دج (785 مليون)" in AR.',
    '- Never call leads "sales" or "revenue". Declared sales only come from converted leads.',
    '- Never invent numbers; always call the provided tools.',
    '- Write actions always ask user confirmation via inline button.',
  ].join('\n')

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: question.slice(0, 1200) },
  ]

  const endpoint = ai.apiUrl || 'https://api.openai.com/v1/chat/completions'
  const model = ai.model || 'gpt-4o-mini'
  const fetcher = ai.fetchImpl ?? fetch
  const capture: PendingToolCapture = {}
  const tools = getToolDefinitions(actor.role)

  try {
    for (let round = 0; round < 4; round++) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 12_000)
      let payload: Record<string, unknown>
      try {
        const res = await fetcher(endpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${ai.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            tools,
            tool_choice: 'auto',
            temperature: 0.1,
          }),
          signal: ctrl.signal,
        })
        if (!res.ok) {
          return { text: slashFallbackText(replyLang) }
        }
        payload = (await res.json()) as Record<string, unknown>
      } finally {
        clearTimeout(timer)
      }

      const choices = Array.isArray(payload.choices) ? payload.choices : []
      const msg = (choices[0] as { message?: ChatMessage } | undefined)?.message
      if (!msg) return { text: slashFallbackText(replyLang) }

      const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : []
      if (toolCalls.length === 0) {
        if (capture.pending) {
          const summary = replyLang === 'ar' ? capture.pending.summaryAr : capture.pending.summaryFr
          return {
            text: summary,
            replyMarkup: buildPendingKeyboard(capture.pending.pendingActionId, replyLang),
          }
        }
        if (capture.ambiguousLeads && capture.ambiguousLeads.leads.length > 1) {
          return {
            text: msg.content?.trim() || (replyLang === 'ar' ? 'تم العثور على عدة طلبات، اختر الملف:' : 'Plusieurs dossiers trouvés, choisissez :'),
            replyMarkup: buildAmbiguousLeadKeyboard(capture.ambiguousLeads.leads),
          }
        }
        return { text: msg.content?.trim() || slashFallbackText(replyLang) }
      }

      messages.push({
        role: 'assistant',
        content: msg.content ?? null,
        tool_calls: toolCalls,
      })

      for (const tc of toolCalls) {
        let parsedArgs: Record<string, unknown> = {}
        try {
          parsedArgs = JSON.parse(tc.function.arguments || '{}') as Record<string, unknown>
        } catch {
          parsedArgs = {}
        }
        const toolOut = await executeTelegramTool(tc.function.name, parsedArgs, actor, db, capture, now)
        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(toolOut),
        })
      }

      // Immediately ask user confirmation on pending write without leaking unnecessary AI loops
      if (capture.pending) {
        const summary = replyLang === 'ar' ? capture.pending.summaryAr : capture.pending.summaryFr
        return {
          text: `${summary}\n\n${replyLang === 'ar' ? 'يرجى التأكيد خلال 5 دقائق.' : 'Confirmez dans les 5 minutes.'}`,
          replyMarkup: buildPendingKeyboard(capture.pending.pendingActionId, replyLang),
        }
      }
      if (capture.ambiguousLeads && capture.ambiguousLeads.leads.length > 1) {
        return {
          text:
            replyLang === 'ar'
              ? `تم العثور على ${capture.ambiguousLeads.leads.length} طلبات مطابقة. اختر الملف المطلوب:`
              : `${capture.ambiguousLeads.leads.length} dossiers correspondants trouvés. Choisissez :`,
          replyMarkup: buildAmbiguousLeadKeyboard(capture.ambiguousLeads.leads),
        }
      }
    }

    return { text: slashFallbackText(replyLang) }
  } catch {
    return { text: slashFallbackText(replyLang) }
  }
}
