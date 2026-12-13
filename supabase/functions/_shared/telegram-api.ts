// Telegram Bot API helpers + Algiers formatting utilities (Deno Edge + Node Vitest compatible).

export interface TelegramInlineButton {
  text: string
  callback_data?: string
  url?: string
}

export interface TelegramReplyMarkup {
  inline_keyboard: TelegramInlineButton[][]
}

export interface TelegramApiClient {
  sendMessage: (chatId: number | string, text: string, replyMarkup?: TelegramReplyMarkup) => Promise<void>
  editMessageText: (chatId: number | string, messageId: number, text: string, replyMarkup?: TelegramReplyMarkup) => Promise<void>
  answerCallbackQuery: (callbackQueryId: string, text?: string) => Promise<void>
}

export const ALGIERS_TZ = 'Africa/Algiers'

export async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Space-grouped Western digits for consistent readability in both FR and AR. */
export function formatNum(n: number): string {
  return Math.trunc(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

/** Mandatory Phase 10 money format: `"7 850 000 DA (785 millions)"` (or Arabic equivalent). */
export function formatDzdBot(amount: number | null | undefined, priceType: string | null | undefined, lang: 'fr' | 'ar'): string {
  if (priceType === 'on_request' || amount == null) {
    return lang === 'ar' ? 'السعر عند الطلب' : 'Prix sur demande'
  }
  const millions = Math.round(amount / 10_000)
  if (lang === 'ar') {
    return `${formatNum(amount)} دج (${formatNum(millions)} مليون)`
  }
  return `${formatNum(amount)} DA (${formatNum(millions)} millions)`
}

/** Date formatted as `dd/mm` in `Africa/Algiers`. */
export function formatDateDdMm(value: string | Date, nowRef = new Date()): string {
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return formatDateDdMm(nowRef)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ALGIERS_TZ,
    day: '2-digit',
    month: '2-digit',
  }).formatToParts(d)
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  return `${day}/${month}`
}

/** Returns Algiers local YYYY-MM-DD, day-start UTC ISO, `dd/mm`, and HH:mm. */
export function algiersTimeContext(now = new Date()): {
  ymd: string
  ddmm: string
  time: string
  dayStartIso: string
  monthStartIso: string
  sevenDaysAgoIso: string
  thirtyDaysAgoIso: string
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ALGIERS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  const y = get('year')
  const m = get('month')
  const d = get('day')
  const hr = get('hour')
  const mn = get('minute')
  // Africa/Algiers is permanently UTC+01:00 (no DST)
  const dayStart = new Date(`${y}-${m}-${d}T00:00:00+01:00`)
  const monthStart = new Date(`${y}-${m}-01T00:00:00+01:00`)
  return {
    ymd: `${y}-${m}-${d}`,
    ddmm: `${d}/${m}`,
    time: `${hr}:${mn}`,
    dayStartIso: dayStart.toISOString(),
    monthStartIso: monthStart.toISOString(),
    sevenDaysAgoIso: new Date(dayStart.getTime() - 6 * 86_400_000).toISOString(),
    thirtyDaysAgoIso: new Date(dayStart.getTime() - 29 * 86_400_000).toISOString(),
  }
}

export function createTelegramApi(botToken: string | undefined, fetchImpl: typeof fetch = fetch): TelegramApiClient {
  const call = async (method: string, payload: Record<string, unknown>) => {
    if (!botToken) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 8000)
    try {
      const res = await fetchImpl(`https://api.telegram.org/bot${botToken}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      })
      if (!res.ok) {
        throw new Error(`telegram_api_${method}_${res.status}`)
      }
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    sendMessage: (chat_id, text, reply_markup) =>
      call('sendMessage', {
        chat_id,
        text: text.slice(0, 4000),
        disable_web_page_preview: true,
        ...(reply_markup ? { reply_markup } : {}),
      }),
    editMessageText: (chat_id, message_id, text, reply_markup) =>
      call('editMessageText', {
        chat_id,
        message_id,
        text: text.slice(0, 4000),
        disable_web_page_preview: true,
        ...(reply_markup ? { reply_markup } : {}),
      }),
    answerCallbackQuery: (callback_query_id, text) =>
      call('answerCallbackQuery', {
        callback_query_id,
        ...(text ? { text: text.slice(0, 180) } : {}),
      }),
  }
}
