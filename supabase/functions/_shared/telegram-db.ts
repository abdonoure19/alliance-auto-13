import type { SupabaseClient } from '@supabase/supabase-js'

import type { BotLeadItem, BotVehicleItem, TelegramActor, TelegramBotDb, TelegramBotRole } from './telegram-tools.ts'

function mapVehicleRow(row: Record<string, unknown>): BotVehicleItem {
  const brand = row.brands as { name?: string } | null
  const model = row.models as { name?: string } | null
  return {
    id: String(row.id),
    reference: String(row.reference ?? ''),
    brand_name: String(brand?.name ?? ''),
    model_name: model?.name ?? null,
    year: typeof row.year === 'number' ? row.year : null,
    condition: typeof row.condition === 'string' ? row.condition : null,
    status: String(row.status ?? 'draft'),
    price_dzd: typeof row.price_dzd === 'number' ? row.price_dzd : null,
    price_type: typeof row.price_type === 'string' ? row.price_type : null,
    mileage_km: typeof row.mileage_km === 'number' ? row.mileage_km : null,
  }
}

function mapLeadRow(row: Record<string, unknown>): BotLeadItem {
  const c = row.customers as { full_name?: string | null; phone?: string | null } | null
  const v = row.vehicles as {
    reference?: string | null
    year?: number | null
    brands?: { name?: string } | null
    models?: { name?: string } | null
  } | null
  const intake = row.intake_vehicle as {
    brand_name?: string | null
    model_name?: string | null
    year?: number | null
  } | null
  const vLabel = v
    ? `${v.brands?.name ?? ''} ${v.models?.name ?? ''} ${v.year ?? ''}`.trim()
    : intake
      ? [intake.brand_name, intake.model_name, intake.year].filter(Boolean).join(' ').trim()
      : null
  const rawNotes = Array.isArray(row.lead_notes) ? (row.lead_notes as Record<string, unknown>[]) : undefined
  return {
    id: String(row.id),
    reference: String(row.reference ?? ''),
    customer_name: c?.full_name ?? null,
    customer_phone: c?.phone ?? null,
    vehicle_id: typeof row.vehicle_id === 'string' ? row.vehicle_id : null,
    vehicle_label: vLabel || null,
    vehicle_reference: v?.reference ?? null,
    type: String(row.type ?? 'info'),
    source: String(row.source ?? 'direct'),
    status: String(row.status ?? 'new'),
    lost_reason: typeof row.lost_reason === 'string' ? row.lost_reason : null,
    assigned_to: typeof row.assigned_to === 'string' ? row.assigned_to : null,
    follow_up_at: typeof row.follow_up_at === 'string' ? row.follow_up_at : null,
    final_price_dzd: typeof row.final_price_dzd === 'number' ? row.final_price_dzd : null,
    created_at: String(row.created_at ?? ''),
    ...(rawNotes
      ? {
          notes: rawNotes.slice(0, 5).map((n) => ({
            body: String(n.body ?? ''),
            via: String(n.via ?? 'app'),
            created_at: String(n.created_at ?? ''),
          })),
        }
      : {}),
  }
}

export async function findLinkedTelegramActor(db: SupabaseClient, telegramUserId: number): Promise<TelegramActor | null> {
  const { data: link, error } = await db
    .from('telegram_links')
    .select('user_id, chat_id')
    .eq('telegram_user_id', telegramUserId)
    .is('revoked_at', null)
    .maybeSingle()

  if (error || !link) return null

  const { data: profile } = await db
    .from('profiles')
    .select('id, role, language, full_name, is_active')
    .eq('id', link.user_id)
    .maybeSingle()

  if (!profile?.is_active) return null
  if (profile.role !== 'owner' && profile.role !== 'admin' && profile.role !== 'sales') return null

  return {
    userId: String(profile.id),
    telegramUserId,
    chatId: Number(link.chat_id),
    role: profile.role as TelegramBotRole,
    language: profile.language === 'ar' ? 'ar' : 'fr',
    fullName: typeof profile.full_name === 'string' ? profile.full_name : null,
  }
}

export function createSupabaseTelegramDb(db: SupabaseClient): TelegramBotDb {
  return {
    async countVehicles(filters) {
      let q = db
        .from('vehicles')
        .select('id, brands(name), models(name)')
      if (filters.status) q = q.eq('status', filters.status)
      else q = q.neq('status', 'archived')
      if (filters.condition) q = q.eq('condition', filters.condition)

      const { data, error } = await q
      if (error || !data) return 0

      let rows = data as unknown as Record<string, unknown>[]
      if (filters.brand) {
        const needle = filters.brand.trim().toLowerCase()
        rows = rows.filter((r) => String((r.brands as { name?: string } | null)?.name ?? '').toLowerCase().includes(needle))
      }
      if (filters.model) {
        const needle = filters.model.trim().toLowerCase()
        rows = rows.filter((r) => String((r.models as { name?: string } | null)?.name ?? '').toLowerCase().includes(needle))
      }
      return rows.length
    },

    async searchVehicles(filters) {
      let q = db
        .from('vehicles')
        .select('id, reference, year, condition, status, price_dzd, price_type, mileage_km, brands(name), models(name)')
        .order('created_at', { ascending: false })
        .limit(40)

      if (filters.status) q = q.eq('status', filters.status)
      else q = q.neq('status', 'archived')
      if (filters.condition) q = q.eq('condition', filters.condition)

      const { data, error } = await q
      if (error || !data) return []

      let mapped = (data as unknown as Record<string, unknown>[]).map(mapVehicleRow)
      if (filters.query?.trim()) {
        const needle = filters.query.trim().toLowerCase()
        mapped = mapped.filter((v) =>
          `${v.reference} ${v.brand_name} ${v.model_name ?? ''} ${v.year ?? ''}`.toLowerCase().includes(needle),
        )
      }
      return mapped.slice(0, filters.limit ?? 5)
    },

    async topVehicles(metric, startIso, limit) {
      const { data: vehs } = await db
        .from('vehicles')
        .select('id, reference, year, condition, status, price_dzd, price_type, mileage_km, brands(name), models(name)')
        .neq('status', 'archived')

      const byId = new Map<string, BotVehicleItem>()
      for (const r of (vehs ?? []) as unknown as Record<string, unknown>[]) {
        const item = mapVehicleRow(r)
        item.views = 0
        item.leads = 0
        byId.set(item.id, item)
      }

      if (metric === 'views') {
        const { data: evs } = await db
          .from('analytics_events')
          .select('vehicle_id')
          .eq('event', 'vehicle_view')
          .not('vehicle_id', 'is', null)
          .gte('occurred_at', startIso)
        for (const e of evs ?? []) {
          const item = byId.get(String(e.vehicle_id))
          if (item) item.views = (item.views ?? 0) + 1
        }
        return Array.from(byId.values())
          .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
          .slice(0, limit)
      }

      const { data: lds } = await db
        .from('leads')
        .select('vehicle_id')
        .not('vehicle_id', 'is', null)
        .gte('created_at', startIso)
      for (const l of lds ?? []) {
        const item = byId.get(String(l.vehicle_id))
        if (item) item.leads = (item.leads ?? 0) + 1
      }
      return Array.from(byId.values())
        .sort((a, b) => (b.leads ?? 0) - (a.leads ?? 0))
        .slice(0, limit)
    },

    async leadStats(actor, startIso) {
      let q = db
        .from('leads')
        .select('id, type, status, source, assigned_to, follow_up_at, final_price_dzd, created_at')
        .gte('created_at', startIso)
      if (actor.role === 'sales') {
        q = q.or(`assigned_to.eq.${actor.userId},assigned_to.is.null`)
      }
      const { data: periodRows } = await q

      let openQ = db.from('leads').select('id, status, follow_up_at, assigned_to').not('status', 'in', '(converted,lost)')
      if (actor.role === 'sales') {
        openQ = openQ.or(`assigned_to.eq.${actor.userId},assigned_to.is.null`)
      }
      const { data: openRows } = await openQ

      const byStatus: Record<string, number> = {}
      const bySource: Record<string, number> = {}
      let declaredSales = 0
      let consignmentIntake = 0

      for (const r of periodRows ?? []) {
        const st = String(r.status)
        const src = String(r.source)
        const tp = String(r.type ?? 'info')
        byStatus[st] = (byStatus[st] ?? 0) + 1
        bySource[src] = (bySource[src] ?? 0) + 1
        if (tp === 'consignment_intake') {
          consignmentIntake += 1
        }
        if (st === 'converted' && tp !== 'consignment_intake' && typeof r.final_price_dzd === 'number') {
          if (actor.role !== 'sales' || r.assigned_to === actor.userId) {
            declaredSales += r.final_price_dzd
          }
        }
      }

      const nowIso = new Date().toISOString()
      const uncontacted = (openRows ?? []).filter((r) => r.status === 'new').length
      const followUpDue = (openRows ?? []).filter((r) => typeof r.follow_up_at === 'string' && r.follow_up_at <= nowIso).length

      return {
        total: (periodRows ?? []).length,
        by_status: byStatus,
        by_source: bySource,
        consignment_intake: consignmentIntake,
        uncontacted,
        follow_up_due: followUpDue,
        declared_sales_dzd: declaredSales,
      }
    },

    async searchLeads(actor, filters) {
      let q = db
        .from('leads')
        .select(
          'id, reference, vehicle_id, type, source, status, lost_reason, assigned_to, follow_up_at, final_price_dzd, intake_vehicle, created_at, customers(full_name, phone), vehicles(reference, year, brands(name), models(name))',
        )
        .order('created_at', { ascending: false })
        .limit(40)

      if (actor.role === 'sales') {
        q = q.or(`assigned_to.eq.${actor.userId},assigned_to.is.null`)
      }
      if (filters.status) {
        q = q.eq('status', filters.status)
      } else {
        q = q.not('status', 'in', '(converted,lost)')
      }
      if (filters.only_overdue) {
        q = q.lte('follow_up_at', new Date().toISOString())
      }

      const { data, error } = await q
      if (error || !data) return []

      let mapped = (data as unknown as Record<string, unknown>[]).map(mapLeadRow)
      if (filters.query?.trim()) {
        const needle = filters.query.trim().toLowerCase()
        mapped = mapped.filter((l) =>
          `${l.reference} ${l.customer_name ?? ''} ${l.customer_phone ?? ''} ${l.vehicle_label ?? ''} ${l.vehicle_reference ?? ''}`
            .toLowerCase()
            .includes(needle),
        )
      }
      return mapped.slice(0, filters.limit ?? 5)
    },

    async getLead(actor, idOrRef) {
      const trimmed = idOrRef.trim()
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
      let q = db
        .from('leads')
        .select(
          'id, reference, vehicle_id, type, source, status, lost_reason, assigned_to, follow_up_at, final_price_dzd, intake_vehicle, created_at, customers(full_name, phone), vehicles(reference, year, brands(name), models(name)), lead_notes(body, via, created_at)',
        )
      q = isUuid ? q.eq('id', trimmed) : q.eq('reference', trimmed.toUpperCase())
      if (actor.role === 'sales') {
        q = q.or(`assigned_to.eq.${actor.userId},assigned_to.is.null`)
      }
      const { data, error } = await q.maybeSingle()
      if (error || !data) return null
      return mapLeadRow(data as unknown as Record<string, unknown>)
    },

    async createPendingAction(actor, action, params) {
      const { data, error } = await db
        .from('telegram_pending_actions')
        .insert({
          user_id: actor.userId,
          chat_id: actor.chatId,
          action,
          params,
        })
        .select('id')
        .single()
      if (error || !data) throw new Error('pending_insert_failed')
      return String(data.id)
    },
  }
}
