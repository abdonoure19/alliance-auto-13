import type { SupabaseClient } from '@supabase/supabase-js'

import { hoursConfigured, type OpeningHours } from './rules.ts'
import { algiersTimeContext, formatDzdBot, formatNum, type TelegramApiClient, type TelegramInlineButton } from './telegram-api.ts'
import { renderPeriodSummary, type TelegramActor, type TelegramBotDb, type TelegramBotRole } from './telegram-tools.ts'

export interface NewLeadAlertInput {
  leadId: string
  reference: string
  type: string
  source: string
  vehicleLabel?: string | null
  vehicleReference?: string | null
  customerPhone?: string | null
  customerName?: string | null
}

interface LinkedRecipient {
  userId: string
  telegramUserId: number
  chatId: number
  role: TelegramBotRole
  language: 'fr' | 'ar'
  fullName: string | null
  prefs: Record<string, unknown>
}

function wantsTelegramEvent(prefs: Record<string, unknown>, event: 'new_lead' | 'follow_up' | 'daily_summary'): boolean {
  const arr = prefs[event]
  return Array.isArray(arr) && arr.includes('telegram')
}

export async function listActiveTelegramRecipients(db: SupabaseClient): Promise<LinkedRecipient[]> {
  const { data: links } = await db
    .from('telegram_links')
    .select('user_id, telegram_user_id, chat_id')
    .is('revoked_at', null)
  if (!links?.length) return []

  const userIds = Array.from(new Set(links.map((l) => String(l.user_id))))
  const { data: profiles } = await db
    .from('profiles')
    .select('id, role, language, full_name, is_active, notification_prefs')
    .in('id', userIds)
    .eq('is_active', true)

  const byUser = new Map<string, Record<string, unknown>>()
  for (const p of profiles ?? []) {
    byUser.set(String(p.id), p as unknown as Record<string, unknown>)
  }

  const out: LinkedRecipient[] = []
  for (const l of links) {
    const p = byUser.get(String(l.user_id))
    if (!p) continue
    const role = String(p.role)
    if (role !== 'owner' && role !== 'admin' && role !== 'sales') continue
    out.push({
      userId: String(l.user_id),
      telegramUserId: Number(l.telegram_user_id),
      chatId: Number(l.chat_id),
      role,
      language: p.language === 'ar' ? 'ar' : 'fr',
      fullName: typeof p.full_name === 'string' ? p.full_name : null,
      prefs: ((p.notification_prefs as Record<string, unknown> | null) ?? {}),
    })
  }
  return out
}

function buildLeadActionButtons(leadId: string, phone: string | null | undefined, siteUrl?: string, lang: 'fr' | 'ar' = 'fr') {
  const row: TelegramInlineButton[] = []
  if (phone) {
    const clean = phone.replace(/[^\d]/g, '')
    if (clean) {
      row.push({ text: 'WhatsApp', url: `https://wa.me/${clean}` })
    }
  }
  if (siteUrl && /^https:\/\//i.test(siteUrl)) {
    const cleanBase = siteUrl.replace(/\/+$/, '')
    row.push({
      text: lang === 'ar' ? 'فتح في الإدارة' : "Ouvrir dans l'admin",
      url: `${cleanBase}/admin/demandes/${leadId}`,
    })
  }
  return row.length > 0 ? { inline_keyboard: [row] } : undefined
}

/** Sends instant Telegram notification for a newly created form lead. */
export async function dispatchNewLeadTelegramAlerts(
  db: SupabaseClient,
  api: TelegramApiClient,
  alert: NewLeadAlertInput,
  siteUrl?: string,
): Promise<{ sent: number }> {
  const recipients = (await listActiveTelegramRecipients(db)).filter((r) => wantsTelegramEvent(r.prefs, 'new_lead'))
  if (recipients.length === 0) return { sent: 0 }

  // Fetch customer/vehicle/intake info cleanly if caller (like submit-lead) only had leadId
  let customerName = alert.customerName ?? null
  let customerPhone = alert.customerPhone ?? null
  let vehicleLabel = alert.vehicleLabel ?? null
  const vehicleRef = alert.vehicleReference ?? null
  let intakeDesiredDzd: number | null = null

  if (!customerPhone || (!vehicleLabel && (vehicleRef || alert.type === 'consignment_intake'))) {
    const { data: leadRow } = await db
      .from('leads')
      .select('intake_vehicle, customers(full_name, phone), vehicles(reference, year, brands(name), models(name))')
      .eq('id', alert.leadId)
      .maybeSingle()
    if (leadRow) {
      const c = leadRow.customers as { full_name?: string | null; phone?: string | null } | null
      const v = leadRow.vehicles as { year?: number | null; brands?: { name?: string } | null; models?: { name?: string } | null } | null
      const intake = leadRow.intake_vehicle as {
        brand_name?: string | null
        model_name?: string | null
        year?: number | null
        desired_net_price_dzd?: number | null
      } | null
      customerName = customerName ?? c?.full_name ?? null
      customerPhone = customerPhone ?? c?.phone ?? null
      if (v) {
        vehicleLabel = `${v.brands?.name ?? ''} ${v.models?.name ?? ''} ${v.year ?? ''}`.trim()
      } else if (intake) {
        vehicleLabel = [intake.brand_name, intake.model_name, intake.year].filter(Boolean).join(' ').trim() || null
        if (typeof intake.desired_net_price_dzd === 'number') {
          intakeDesiredDzd = intake.desired_net_price_dzd
        }
      }
    }
  }

  let sent = 0
  await Promise.allSettled(
    recipients.map(async (r) => {
      const isAr = r.language === 'ar'
      const isConsignment = alert.type === 'consignment_intake'
      const prefix = isConsignment ? (isAr ? '[إيداع للبيع] ' : '[Dépôt-vente] ') : ''
      const vPart = vehicleLabel || vehicleRef ? `${vehicleLabel ?? ''} ${vehicleRef ? `(${vehicleRef})` : ''}`.trim() : '-'
      const priceLine =
        isConsignment && intakeDesiredDzd != null
          ? isAr
            ? `\n• السعر الصافي المطلوب: ${formatDzdBot(intakeDesiredDzd, 'fixed', 'ar')}`
            : `\n• Prix net souhaité : ${formatDzdBot(intakeDesiredDzd, 'fixed', 'fr')}`
          : ''
      const text = isAr
        ? `🔔 ${prefix}طلب جديد (${alert.reference})\n• النوع: ${isConsignment ? '[إيداع للبيع]' : alert.type} (${alert.source})\n• السيارة: ${vPart}${priceLine}\n• العميل: ${customerName ?? '-'} · ${customerPhone ?? '-'}`
        : `🔔 ${prefix}Nouvelle demande (${alert.reference})\n• Type : ${isConsignment ? '[Dépôt-vente]' : alert.type} (${alert.source})\n• Véhicule : ${vPart}${priceLine}\n• Client : ${customerName ?? '-'} · ${customerPhone ?? '-'}`
      await api.sendMessage(r.chatId, text, buildLeadActionButtons(alert.leadId, customerPhone, siteUrl, r.language))
      sent++
    }),
  )
  return { sent }
}

/** Sends scheduled daily or weekly role-scoped summaries at 20:00 Africa/Algiers. */
export async function runScheduledSummary(
  mode: 'daily' | 'weekly',
  db: SupabaseClient,
  botDb: TelegramBotDb,
  api: TelegramApiClient,
  now = new Date(),
): Promise<{ sent: number }> {
  const recipients = (await listActiveTelegramRecipients(db)).filter((r) => wantsTelegramEvent(r.prefs, 'daily_summary'))
  if (recipients.length === 0) return { sent: 0 }

  const ctx = algiersTimeContext(now)
  const startIso = mode === 'weekly' ? ctx.sevenDaysAgoIso : ctx.dayStartIso
  const [avail, resv, sold, top] = await Promise.all([
    botDb.countVehicles({ status: 'available' }),
    botDb.countVehicles({ status: 'reserved' }),
    botDb.countVehicles({ status: 'sold' }),
    botDb.topVehicles('views', startIso, 3),
  ])

  let sent = 0
  await Promise.allSettled(
    recipients.map(async (r) => {
      const actor: TelegramActor = {
        userId: r.userId,
        telegramUserId: r.telegramUserId,
        chatId: r.chatId,
        role: r.role,
        language: r.language,
        fullName: r.fullName,
      }
      const stats = await botDb.leadStats(actor, startIso)
      const msg = renderPeriodSummary(
        mode === 'weekly' ? 'hebdomadaire' : 'du jour',
        mode === 'weekly' ? 'الأسبوع' : 'اليوم',
        actor,
        {
          avail,
          resv,
          sold,
          totalLeads: stats.total,
          consignmentIntake: stats.consignment_intake ?? 0,
          uncontacted: stats.uncontacted,
          due: stats.follow_up_due,
          salesDzd: stats.declared_sales_dzd,
          top,
        },
      )
      await api.sendMessage(r.chatId, msg)
      sent++
    }),
  )

  return { sent }
}

/** Returns true if showroom opening hours include the current Africa/Algiers weekday & HH:mm. */
export function isShowroomOpenNow(hours: OpeningHours | null | undefined, now = new Date()): boolean {
  if (!hoursConfigured(hours)) return true
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const wkMap: Record<string, string> = { Sun: '0', Mon: '1', Tue: '2', Wed: '3', Thu: '4', Fri: '5', Sat: '6' }
  const wkName = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun'
  const dayKey = wkMap[wkName] ?? '0'
  const hhmm = `${parts.find((p) => p.type === 'hour')?.value ?? '00'}:${parts.find((p) => p.type === 'minute')?.value ?? '00'}`
  const ranges = hours?.[dayKey] ?? []
  return ranges.some((r) => hhmm >= r.open && hhmm <= r.close)
}

/**
 * Checks open leads that are `new` > 2 hours OR `follow_up_at <= now` during showroom opening hours,
 * skips leads reminded within the last 4 hours (no spam), and alerts linked Telegram recipients.
 */
export async function runFollowUpReminders(
  db: SupabaseClient,
  api: TelegramApiClient,
  siteUrl?: string,
  now = new Date(),
): Promise<{ checked: number; reminded: number; skipped_closed?: boolean }> {
  const { data: settings } = await db.from('site_settings').select('hours').eq('id', 1).maybeSingle()
  const hours = (settings?.hours ?? {}) as OpeningHours
  if (!isShowroomOpenNow(hours, now)) {
    return { checked: 0, reminded: 0, skipped_closed: true }
  }

  const twoHoursAgoIso = new Date(now.getTime() - 2 * 3600_000).toISOString()
  const fourHoursAgoIso = new Date(now.getTime() - 4 * 3600_000).toISOString()
  const nowIso = now.toISOString()

  const { data: candidates } = await db
    .from('leads')
    .select('id, reference, type, status, assigned_to, follow_up_at, created_at, last_reminder_at, customers(full_name, phone)')
    .not('status', 'in', '(converted,lost)')
    .order('created_at', { ascending: true })
    .limit(40)

  const dueLeads = (candidates ?? []).filter((l) => {
    const lastRem = typeof l.last_reminder_at === 'string' ? l.last_reminder_at : null
    if (lastRem && lastRem > fourHoursAgoIso) return false
    const isStaleNew = l.status === 'new' && String(l.created_at) <= twoHoursAgoIso
    const isFollowUpDue = typeof l.follow_up_at === 'string' && l.follow_up_at <= nowIso
    return isStaleNew || isFollowUpDue
  })

  if (dueLeads.length === 0) {
    return { checked: (candidates ?? []).length, reminded: 0 }
  }

  const recipients = (await listActiveTelegramRecipients(db)).filter((r) => wantsTelegramEvent(r.prefs, 'follow_up'))
  let reminded = 0

  for (const lead of dueLeads) {
    const assignedTo = typeof lead.assigned_to === 'string' ? lead.assigned_to : null
    const targets = assignedTo
      ? recipients.filter((r) => r.userId === assignedTo)
      : recipients.filter((r) => r.role === 'owner' || r.role === 'admin')

    if (targets.length === 0) continue

    const c = lead.customers as { full_name?: string | null; phone?: string | null } | null
    const isStale = lead.status === 'new'
    const ageHours = Math.max(2, Math.floor((now.getTime() - new Date(String(lead.created_at)).getTime()) / 3600_000))

    let delivered = false
    const isConsignment = lead.type === 'consignment_intake'
    for (const r of targets) {
      const tag = isConsignment ? (r.language === 'ar' ? '[إيداع للبيع] ' : '[Dépôt-vente] ') : ''
      const text =
        r.language === 'ar'
          ? `⏰ ${tag}تذكير متابعة (${lead.reference})\n• العميل: ${c?.full_name ?? '-'} · ${c?.phone ?? '-'}\n• السبب: ${isStale ? `طلب جديد بدون تواصل منذ ${formatNum(ageHours)} ساعات` : 'موعد متابعة مستحق'}`
          : `⏰ ${tag}Rappel relance (${lead.reference})\n• Client : ${c?.full_name ?? '-'} · ${c?.phone ?? '-'}\n• Motif : ${isStale ? `demande nouvelle depuis ${formatNum(ageHours)}h` : 'relance arrivée à échéance'}`
      try {
        await api.sendMessage(r.chatId, text, buildLeadActionButtons(String(lead.id), c?.phone, siteUrl, r.language))
        delivered = true
      } catch {
        // continue to next recipient
      }
    }

    if (delivered) {
      await db.from('leads').update({ last_reminder_at: nowIso }).eq('id', lead.id)
      reminded++
    }
  }

  return { checked: (candidates ?? []).length, reminded }
}
