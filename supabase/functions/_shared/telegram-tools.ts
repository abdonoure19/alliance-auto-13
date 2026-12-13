import type { StaffRole } from './staff.ts'
import { algiersTimeContext, formatDzdBot, formatNum } from './telegram-api.ts'

export type TelegramBotRole = 'owner' | 'admin' | 'sales'

export interface TelegramActor {
  userId: string
  telegramUserId: number
  chatId: number
  role: TelegramBotRole
  language: 'fr' | 'ar'
  fullName: string | null
}

export interface BotVehicleItem {
  id: string
  reference: string
  brand_name: string
  model_name: string | null
  year: number | null
  condition: string | null
  status: string
  price_dzd: number | null
  price_type: string | null
  mileage_km: number | null
  views?: number
  leads?: number
}

export interface BotLeadItem {
  id: string
  reference: string
  customer_name: string | null
  customer_phone: string | null
  vehicle_id: string | null
  vehicle_label: string | null
  vehicle_reference: string | null
  type: string
  source: string
  status: string
  lost_reason: string | null
  assigned_to: string | null
  follow_up_at: string | null
  final_price_dzd: number | null
  created_at: string
  notes?: { body: string; via: string; created_at: string }[]
}

export interface PendingConfirmationSpec {
  pendingActionId: string
  action: 'add_lead_note' | 'update_lead_status' | 'set_follow_up' | 'update_vehicle_status'
  summaryFr: string
  summaryAr: string
}

export interface TelegramBotDb {
  countVehicles: (filters: {
    status?: string
    condition?: string
    brand?: string
    model?: string
  }) => Promise<number>
  searchVehicles: (filters: {
    query?: string
    status?: string
    condition?: string
    limit?: number
  }) => Promise<BotVehicleItem[]>
  topVehicles: (metric: 'views' | 'leads', startIso: string, limit: number) => Promise<BotVehicleItem[]>
  leadStats: (
    actor: TelegramActor,
    startIso: string,
  ) => Promise<{
    total: number
    by_status: Record<string, number>
    by_source: Record<string, number>
    consignment_intake?: number
    uncontacted: number
    follow_up_due: number
    declared_sales_dzd: number
  }>
  searchLeads: (
    actor: TelegramActor,
    filters: { query?: string; status?: string; only_overdue?: boolean; limit?: number },
  ) => Promise<BotLeadItem[]>
  getLead: (actor: TelegramActor, idOrRef: string) => Promise<BotLeadItem | null>
  createPendingAction: (
    actor: TelegramActor,
    action: PendingConfirmationSpec['action'],
    params: Record<string, unknown>,
  ) => Promise<string>
}

export const READ_TOOL_NAMES = [
  'count_vehicles',
  'search_vehicles',
  'top_vehicles',
  'lead_counts',
  'search_leads',
  'get_lead',
  'period_summary',
] as const

export const WRITE_TOOL_NAMES = [
  'add_lead_note',
  'update_lead_status',
  'set_follow_up',
  'update_vehicle_status',
] as const

export type TelegramToolName = (typeof READ_TOOL_NAMES)[number] | (typeof WRITE_TOOL_NAMES)[number]

export interface PendingToolCapture {
  pending?: PendingConfirmationSpec
  ambiguousLeads?: { actionPrompt?: string; leads: BotLeadItem[] }
}

function periodStartIso(period: string | undefined, now = new Date()): string {
  const ctx = algiersTimeContext(now)
  if (period === 'today') return ctx.dayStartIso
  if (period === 'month') return ctx.monthStartIso
  if (period === '30d') return ctx.thirtyDaysAgoIso
  return ctx.sevenDaysAgoIso
}

export function canWriteViaTelegram(role: StaffRole): boolean {
  return role === 'owner' || role === 'admin'
}

export function getToolDefinitions(role: TelegramBotRole) {
  const readTools = [
    {
      type: 'function' as const,
      function: {
        name: 'count_vehicles',
        description: 'Count showroom vehicles by status (available, reserved, sold, draft), condition (new, used), brand, or model.',
        parameters: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['available', 'reserved', 'sold', 'draft', 'archived'] },
            condition: { type: 'string', enum: ['new', 'used'] },
            brand: { type: 'string' },
            model: { type: 'string' },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'search_vehicles',
        description: 'Search vehicles by keyword, reference AA13-XXXX, status, or condition.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            status: { type: 'string', enum: ['available', 'reserved', 'sold', 'draft', 'archived'] },
            condition: { type: 'string', enum: ['new', 'used'] },
            limit: { type: 'integer', minimum: 1, maximum: 10 },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'top_vehicles',
        description: 'Get top performing vehicles ordered by views or leads over today, 7d, 30d, or month.',
        parameters: {
          type: 'object',
          properties: {
            metric: { type: 'string', enum: ['views', 'leads'] },
            period: { type: 'string', enum: ['today', '7d', '30d', 'month'] },
          },
          required: ['metric'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'lead_counts',
        description: 'Count leads/inquiries over a period (today, 7d, 30d, month), optionally grouped by status or source.',
        parameters: {
          type: 'object',
          properties: {
            period: { type: 'string', enum: ['today', '7d', '30d', 'month'] },
            group_by: { type: 'string', enum: ['status', 'source'] },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'search_leads',
        description: 'Search leads by customer name, phone, reference D-XXXXXX, status, or overdue follow-up.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            status: {
              type: 'string',
              enum: ['new', 'contacted', 'negotiating', 'test_drive_scheduled', 'reserved', 'converted', 'lost'],
            },
            only_overdue: { type: 'boolean' },
            limit: { type: 'integer', minimum: 1, maximum: 10 },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'get_lead',
        description: 'Get full details and recent notes for a single lead by UUID or D-XXXXXX reference.',
        parameters: {
          type: 'object',
          properties: {
            id: { type: 'string' },
          },
          required: ['id'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'period_summary',
        description: 'Summary of activity (new leads, uncontacted leads, vehicle stock counts, top 3 viewed vehicles) for today, 7d, or month.',
        parameters: {
          type: 'object',
          properties: {
            period: { type: 'string', enum: ['today', '7d', 'month'] },
          },
        },
      },
    },
  ]

  if (!canWriteViaTelegram(role)) {
    return readTools
  }

  return [
    ...readTools,
    {
      type: 'function' as const,
      function: {
        name: 'add_lead_note',
        description: 'Queue an internal staff note on a lead (always creates a confirmation button first). Accepts lead_id (UUID, D-ref, or customer name query).',
        parameters: {
          type: 'object',
          properties: {
            lead_id: { type: 'string' },
            body: { type: 'string', minLength: 1, maxLength: 1000 },
          },
          required: ['lead_id', 'body'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'update_lead_status',
        description: 'Queue a lead status transition (always creates a confirmation button first). Reason is required when status is lost.',
        parameters: {
          type: 'object',
          properties: {
            lead_id: { type: 'string' },
            status: {
              type: 'string',
              enum: ['new', 'contacted', 'negotiating', 'test_drive_scheduled', 'reserved', 'converted', 'lost'],
            },
            reason: { type: 'string', enum: ['price', 'bought_elsewhere', 'no_answer', 'financing', 'other'] },
            final_price_dzd: { type: 'integer', minimum: 0 },
          },
          required: ['lead_id', 'status'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'set_follow_up',
        description: 'Queue a follow-up reminder ISO timestamp or YYYY-MM-DD date on a lead (always creates a confirmation button first).',
        parameters: {
          type: 'object',
          properties: {
            lead_id: { type: 'string' },
            date: { type: 'string' },
          },
          required: ['lead_id', 'date'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'update_vehicle_status',
        description: 'Queue a vehicle status update (available, reserved, sold, draft, archived). Always creates a confirmation button first.',
        parameters: {
          type: 'object',
          properties: {
            vehicle_id: { type: 'string' },
            status: { type: 'string', enum: ['draft', 'available', 'reserved', 'sold', 'archived'] },
          },
          required: ['vehicle_id', 'status'],
        },
      },
    },
  ]
}

async function resolveLeadForWrite(
  db: TelegramBotDb,
  actor: TelegramActor,
  idOrQuery: string,
  capture: PendingToolCapture,
): Promise<{ lead?: BotLeadItem; error?: string }> {
  const trimmed = idOrQuery.trim()
  if (/^[0-9a-f-]{36}$/i.test(trimmed) || /^D-\d+$/i.test(trimmed)) {
    const direct = await db.getLead(actor, trimmed)
    if (direct) return { lead: direct }
    return { error: 'lead_not_found' }
  }
  const matches = await db.searchLeads(actor, { query: trimmed, limit: 5 })
  if (matches.length === 0) return { error: 'lead_not_found' }
  if (matches.length > 1) {
    capture.ambiguousLeads = { leads: matches }
    return { error: 'ambiguous_lead' }
  }
  return { lead: matches[0] }
}

function parseFollowUpIso(raw: string): string | null {
  const s = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return `${s}T10:00:00+01:00`
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export async function executeTelegramTool(
  name: string,
  args: Record<string, unknown>,
  actor: TelegramActor,
  db: TelegramBotDb,
  capture: PendingToolCapture = {},
  now = new Date(),
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'count_vehicles': {
      const count = await db.countVehicles({
        status: typeof args.status === 'string' ? args.status : undefined,
        condition: typeof args.condition === 'string' ? args.condition : undefined,
        brand: typeof args.brand === 'string' ? args.brand : undefined,
        model: typeof args.model === 'string' ? args.model : undefined,
      })
      return { count, filters: args }
    }

    case 'search_vehicles': {
      const rows = await db.searchVehicles({
        query: typeof args.query === 'string' ? args.query : undefined,
        status: typeof args.status === 'string' ? args.status : undefined,
        condition: typeof args.condition === 'string' ? args.condition : undefined,
        limit: typeof args.limit === 'number' ? Math.min(10, Math.max(1, args.limit)) : 5,
      })
      return {
        count: rows.length,
        vehicles: rows.map((v) => ({
          id: v.id,
          reference: v.reference,
          label: `${v.brand_name} ${v.model_name ?? ''} ${v.year ?? ''}`.trim(),
          status: v.status,
          price_formatted: formatDzdBot(v.price_dzd, v.price_type, actor.language),
        })),
      }
    }

    case 'top_vehicles': {
      const metric = args.metric === 'leads' ? 'leads' : 'views'
      const startIso = periodStartIso(typeof args.period === 'string' ? args.period : '7d', now)
      const rows = await db.topVehicles(metric, startIso, 5)
      return {
        metric,
        vehicles: rows.map((v) => ({
          reference: v.reference,
          label: `${v.brand_name} ${v.model_name ?? ''}`.trim(),
          views: v.views ?? 0,
          leads: v.leads ?? 0,
        })),
      }
    }

    case 'lead_counts': {
      const startIso = periodStartIso(typeof args.period === 'string' ? args.period : '7d', now)
      const stats = await db.leadStats(actor, startIso)
      const intakeTag = actor.language === 'ar' ? '[إيداع للبيع]' : '[Dépôt-vente]'
      return {
        period: args.period ?? '7d',
        total: stats.total,
        consignment_intake: stats.consignment_intake ?? 0,
        ...(stats.consignment_intake ? { consignment_label: `${intakeTag}: ${stats.consignment_intake}` } : {}),
        uncontacted: stats.uncontacted,
        follow_up_due: stats.follow_up_due,
        ...(args.group_by === 'source' ? { by_source: stats.by_source } : { by_status: stats.by_status }),
      }
    }

    case 'search_leads': {
      const rows = await db.searchLeads(actor, {
        query: typeof args.query === 'string' ? args.query : undefined,
        status: typeof args.status === 'string' ? args.status : undefined,
        only_overdue: Boolean(args.only_overdue),
        limit: typeof args.limit === 'number' ? Math.min(10, Math.max(1, args.limit)) : 5,
      })
      if (rows.length > 1 && typeof args.query === 'string' && args.query.trim().length > 0) {
        capture.ambiguousLeads = { leads: rows }
      }
      const intakeTag = actor.language === 'ar' ? '[إيداع للبيع]' : '[Dépôt-vente]'
      return {
        count: rows.length,
        leads: rows.map((l) => ({
          id: l.id,
          reference: l.reference,
          type: l.type,
          ...(l.type === 'consignment_intake' ? { label: intakeTag } : {}),
          customer_name: l.customer_name,
          phone: l.customer_phone,
          vehicle: l.type === 'consignment_intake' ? `${intakeTag} ${l.vehicle_label ?? ''}`.trim() : l.vehicle_label,
          status: l.status,
          source: l.source,
        })),
      }
    }

    case 'get_lead': {
      const id = typeof args.id === 'string' ? args.id : ''
      if (!id) return { error: 'missing_id' }
      const lead = await db.getLead(actor, id)
      return lead ? { lead } : { error: 'not_found' }
    }

    case 'period_summary': {
      const p = typeof args.period === 'string' ? args.period : 'today'
      const startIso = periodStartIso(p, now)
      const [avail, resv, sold, stats, top] = await Promise.all([
        db.countVehicles({ status: 'available' }),
        db.countVehicles({ status: 'reserved' }),
        db.countVehicles({ status: 'sold' }),
        db.leadStats(actor, startIso),
        db.topVehicles('views', startIso, 3),
      ])
      return {
        period: p,
        stock: { available: avail, reserved: resv, sold },
        leads: {
          new_or_period: stats.total,
          uncontacted: stats.uncontacted,
          follow_up_due: stats.follow_up_due,
          declared_sales_formatted:
            actor.role === 'sales' ? undefined : formatDzdBot(stats.declared_sales_dzd, 'fixed', actor.language),
        },
        top_vehicles: top.map((v) => ({
          reference: v.reference,
          label: `${v.brand_name} ${v.model_name ?? ''}`.trim(),
          views: v.views ?? 0,
        })),
      }
    }

    case 'add_lead_note': {
      if (!canWriteViaTelegram(actor.role)) return { error: 'forbidden_sales_write' }
      const leadInput = typeof args.lead_id === 'string' ? args.lead_id : ''
      const body = typeof args.body === 'string' ? args.body.trim() : ''
      if (!leadInput || !body) return { error: 'invalid_args' }
      const resolved = await resolveLeadForWrite(db, actor, leadInput, capture)
      if (!resolved.lead) return { error: resolved.error }

      const pendingActionId = await db.createPendingAction(actor, 'add_lead_note', {
        lead_id: resolved.lead.id,
        body: body.slice(0, 1000),
      })
      const customerLabel = resolved.lead.customer_name || resolved.lead.reference
      capture.pending = {
        pendingActionId,
        action: 'add_lead_note',
        summaryFr: `Ajouter note sur ${resolved.lead.reference} (${customerLabel}) :\n« ${body} »`,
        summaryAr: `إضافة ملاحظة على الطلب ${resolved.lead.reference} (${customerLabel}):\n«${body}»`,
      }
      return { confirmation_required: true, pending_action_id: pendingActionId, reference: resolved.lead.reference }
    }

    case 'update_lead_status': {
      if (!canWriteViaTelegram(actor.role)) return { error: 'forbidden_sales_write' }
      const leadInput = typeof args.lead_id === 'string' ? args.lead_id : ''
      const status = typeof args.status === 'string' ? args.status : ''
      const reason = typeof args.reason === 'string' ? args.reason : null
      if (!leadInput || !status) return { error: 'invalid_args' }
      if (status === 'lost' && !reason) return { error: 'lost_reason_required' }

      const resolved = await resolveLeadForWrite(db, actor, leadInput, capture)
      if (!resolved.lead) return { error: resolved.error }

      const finalPrice = typeof args.final_price_dzd === 'number' ? Math.trunc(args.final_price_dzd) : null
      const pendingActionId = await db.createPendingAction(actor, 'update_lead_status', {
        lead_id: resolved.lead.id,
        status,
        reason,
        final_price_dzd: finalPrice,
      })
      capture.pending = {
        pendingActionId,
        action: 'update_lead_status',
        summaryFr: `Passer ${resolved.lead.reference} (${resolved.lead.customer_name ?? ''}) au statut « ${status} »${reason ? ` (${reason})` : ''}.`,
        summaryAr: `تغيير حالة الطلب ${resolved.lead.reference} إلى «${status}».`,
      }
      return { confirmation_required: true, pending_action_id: pendingActionId }
    }

    case 'set_follow_up': {
      if (!canWriteViaTelegram(actor.role)) return { error: 'forbidden_sales_write' }
      const leadInput = typeof args.lead_id === 'string' ? args.lead_id : ''
      const dateRaw = typeof args.date === 'string' ? args.date : ''
      const iso = parseFollowUpIso(dateRaw)
      if (!leadInput || !iso) return { error: 'invalid_args' }

      const resolved = await resolveLeadForWrite(db, actor, leadInput, capture)
      if (!resolved.lead) return { error: resolved.error }

      const pendingActionId = await db.createPendingAction(actor, 'set_follow_up', {
        lead_id: resolved.lead.id,
        follow_up_at: iso,
      })
      capture.pending = {
        pendingActionId,
        action: 'set_follow_up',
        summaryFr: `Programmer une relance pour ${resolved.lead.reference} le ${dateRaw}.`,
        summaryAr: `تحديد موعد متابعة للطلب ${resolved.lead.reference} بتاريخ ${dateRaw}.`,
      }
      return { confirmation_required: true, pending_action_id: pendingActionId }
    }

    case 'update_vehicle_status': {
      if (!canWriteViaTelegram(actor.role)) return { error: 'forbidden_sales_write' }
      const vehicleInput = typeof args.vehicle_id === 'string' ? args.vehicle_id : ''
      const status = typeof args.status === 'string' ? args.status : ''
      if (!vehicleInput || !['draft', 'available', 'reserved', 'sold', 'archived'].includes(status)) {
        return { error: 'invalid_args' }
      }
      const matches = await db.searchVehicles({ query: vehicleInput, limit: 2 })
      const target = matches.find((v) => v.id === vehicleInput || v.reference.toUpperCase() === vehicleInput.toUpperCase()) ?? matches[0]
      if (!target) return { error: 'vehicle_not_found' }

      const pendingActionId = await db.createPendingAction(actor, 'update_vehicle_status', {
        vehicle_id: target.id,
        status,
      })
      capture.pending = {
        pendingActionId,
        action: 'update_vehicle_status',
        summaryFr: `Passer le véhicule ${target.reference} (${target.brand_name} ${target.model_name ?? ''}) au statut « ${status} ».`,
        summaryAr: `تغيير حالة السيارة ${target.reference} إلى «${status}».`,
      }
      return { confirmation_required: true, pending_action_id: pendingActionId }
    }

    default:
      return { error: 'unknown_tool' }
  }
}

export function renderPeriodSummary(
  periodLabelFr: string,
  periodLabelAr: string,
  actor: TelegramActor,
  summary: {
    avail: number
    resv: number
    sold: number
    totalLeads: number
    consignmentIntake?: number
    uncontacted: number
    due: number
    salesDzd: number
    top: BotVehicleItem[]
  },
): string {
  const ctx = algiersTimeContext()
  const isAr = actor.language === 'ar'
  const intakeCount = summary.consignmentIntake ?? 0
  const intakeSuffix =
    intakeCount > 0
      ? isAr
        ? ` · [إيداع للبيع]: ${formatNum(intakeCount)}`
        : ` · [Dépôt-vente] : ${formatNum(intakeCount)}`
      : ''
  const lines = isAr
    ? [
        `📊 ملخص ${periodLabelAr} (${ctx.ddmm})`,
        `• طلبات جديدة: ${formatNum(summary.totalLeads)} (غير متواصل معها: ${formatNum(summary.uncontacted)}، متابعة اليوم: ${formatNum(summary.due)}${intakeSuffix})`,
        `• المخزون: ${formatNum(summary.avail)} متاحة · ${formatNum(summary.resv)} محجوزة · ${formatNum(summary.sold)} مباعة`,
      ]
    : [
        `📊 Résumé ${periodLabelFr} (${ctx.ddmm})`,
        `• Demandes : ${formatNum(summary.totalLeads)} (non contactées : ${formatNum(summary.uncontacted)}, à relancer : ${formatNum(summary.due)}${intakeSuffix})`,
        `• Stock : ${formatNum(summary.avail)} disp. · ${formatNum(summary.resv)} rés. · ${formatNum(summary.sold)} vendus`,
      ]

  if (actor.role !== 'sales' && summary.salesDzd > 0) {
    lines.push(
      isAr
        ? `• المبيعات المصرح بها: ${formatDzdBot(summary.salesDzd, 'fixed', 'ar')}`
        : `• Ventes déclarées : ${formatDzdBot(summary.salesDzd, 'fixed', 'fr')}`,
    )
  }

  if (summary.top.length > 0) {
    lines.push(isAr ? '• الأكثر مشاهدة:' : '• Top 3 vus :')
    for (const v of summary.top.slice(0, 3)) {
      lines.push(`  - ${v.reference} ${v.brand_name} ${v.model_name ?? ''} (${formatNum(v.views ?? 0)})`)
    }
  }

  return lines.join('\n')
}
