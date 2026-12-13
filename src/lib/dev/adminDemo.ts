// DEV ONLY — loaded through `import.meta.env.DEV && !isSupabaseConfigured`,
// so it never reaches the production bundle (`dist/`).
import { computeDeclaredSalesDzd } from '@/lib/admin/salesMetrics'
import type { AdminDashboardData } from '@/lib/data/adminDashboard'
import type { LeadStatus, OwnershipFilter, StaffRole } from '@/types/database'

const DEMO_LEADS_SAMPLE: { status: LeadStatus; final_price_dzd: number | null }[] = [
  { status: 'new', final_price_dzd: null },
  { status: 'contacted', final_price_dzd: null },
  { status: 'negotiating', final_price_dzd: 4_200_000 }, // must NOT count
  { status: 'reserved', final_price_dzd: 5_100_000 }, // must NOT count
  { status: 'converted', final_price_dzd: 4_150_000 },
  { status: 'converted', final_price_dzd: 6_800_000 },
  { status: 'converted', final_price_dzd: 3_450_000 },
  { status: 'converted', final_price_dzd: null }, // converted without price -> must NOT count
  { status: 'lost', final_price_dzd: null },
]

function isoDayOffset(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toISOString().slice(0, 10)
}

function isoMonthOffset(monthsAgo: number): string {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - monthsAgo)
  return d.toISOString().slice(0, 10)
}

export function buildDevDashboard(role: StaffRole, ownershipFilter: OwnershipFilter = 'all'): AdminDashboardData {
  const salesLeads = role === 'sales' ? DEMO_LEADS_SAMPLE.slice(0, 5) : DEMO_LEADS_SAMPLE
  const declared = computeDeclaredSalesDzd(salesLeads)
  const declaredTotal =
    ownershipFilter === 'consignment' ? Math.round(declared.totalDzd * 0.35) : ownershipFilter === 'own_stock' ? Math.round(declared.totalDzd * 0.65) : declared.totalDzd
  const declaredCount =
    ownershipFilter === 'consignment' ? 1 : ownershipFilter === 'own_stock' ? Math.max(1, declared.count - 1) : declared.count

  const viewsDaily = Array.from({ length: 30 }, (_, idx) => {
    const i = 29 - idx
    const base = 360 + ((i * 73) % 420)
    return { period: isoDayOffset(i), value: role === 'sales' ? 0 : base }
  })

  const viewsMonthly = Array.from({ length: 12 }, (_, idx) => {
    const i = 11 - idx
    return { period: isoMonthOffset(i), value: role === 'sales' ? 0 : 9800 + ((i * 1750) % 8600) }
  })

  const leadsDaily = Array.from({ length: 30 }, (_, idx) => {
    const i = 29 - idx
    const total = role === 'content' ? 0 : role === 'sales' ? (i % 3) + 1 : 2 + ((i * 5) % 9)
    const conv = role === 'content' ? 0 : i % 7 === 0 ? 1 : 0
    return { period: isoDayOffset(i), value: total, converted: conv }
  })

  const leadsMonthly = Array.from({ length: 12 }, (_, idx) => {
    const i = 11 - idx
    const total = role === 'content' ? 0 : role === 'sales' ? 18 + (i % 9) : 45 + ((i * 13) % 40)
    const conv = role === 'content' ? 0 : role === 'sales' ? 1 + (i % 2) : 3 + (i % 4)
    return { period: isoMonthOffset(i), value: total, converted: conv }
  })

  const isContentOnly = role === 'content'
  const isSales = role === 'sales'

  const isOwnerOrAdmin = role === 'owner' || role === 'admin'
  const showConsignment = isOwnerOrAdmin && ownershipFilter !== 'own_stock'

  return {
    generated_at: new Date().toISOString(),
    ownership_filter: ownershipFilter,
    kpi: {
      vehicles_total: isContentOnly ? 0 : ownershipFilter === 'consignment' ? 2 : ownershipFilter === 'own_stock' ? 10 : 12,
      vehicles_available: isContentOnly ? 0 : ownershipFilter === 'consignment' ? 1 : ownershipFilter === 'own_stock' ? 8 : 9,
      vehicles_reserved: isContentOnly ? 0 : ownershipFilter === 'consignment' ? 0 : 2,
      vehicles_sold_month: isContentOnly ? 0 : isSales ? 1 : ownershipFilter === 'consignment' ? 1 : 3,
      leads_new_today: isContentOnly ? 0 : isSales ? 2 : 5,
      leads_uncontacted: isContentOnly ? 0 : isSales ? 1 : 4,
      leads_follow_up_today: isContentOnly ? 0 : isSales ? 2 : 3,
      leads_converted_month: isContentOnly ? 0 : declaredCount,
      declared_sales_dzd_month: isContentOnly ? 0 : declaredTotal,
      declared_sales_count_month: isContentOnly ? 0 : declaredCount,
      consignment_commissions_dzd_month: showConsignment ? 510_000 : 0,
      consignment_commissions_settled_dzd_month: showConsignment ? 260_000 : 0,
      consignment_commissions_pending_dzd_month: showConsignment ? 250_000 : 0,
      vehicle_views_7d: isSales ? 0 : 4820,
    },
    views_daily: viewsDaily,
    views_monthly: viewsMonthly,
    leads_daily: leadsDaily,
    leads_monthly: leadsMonthly,
    leads_by_source: isContentOnly
      ? []
      : [
          { source: 'tiktok', value: isSales ? 14 : 54 },
          { source: 'instagram', value: isSales ? 7 : 24 },
          { source: 'whatsapp', value: isSales ? 5 : 14 },
          { source: 'facebook', value: isSales ? 3 : 11 },
          { source: 'google', value: isSales ? 2 : 9 },
          { source: 'direct', value: isSales ? 2 : 8 },
        ],
    stock_by_status: isContentOnly
      ? []
      : [
          { key: 'available', value: 9 },
          { key: 'reserved', value: 2 },
          { key: 'sold', value: 1 },
          { key: 'draft', value: 0 },
        ],
    stock_by_body: isContentOnly
      ? []
      : [
          { key: 'suv', value: 4 },
          { key: 'citadine', value: 3 },
          { key: 'berline', value: 2 },
          { key: 'compacte', value: 2 },
        ],
    top_by_views: [
      { vehicle_id: '1', reference: 'AA13-0001', brand_name: 'Renault', model_name: 'Clio', year: 2023, status: 'available', views: 1240, leads: 18 },
      { vehicle_id: '2', reference: 'AA13-0005', brand_name: 'Hyundai', model_name: 'Tucson', year: 2022, status: 'available', views: 980, leads: 11 },
      { vehicle_id: '3', reference: 'AA13-0012', brand_name: 'Mercedes-Benz', model_name: 'GLC', year: 2024, status: 'available', views: 865, leads: 9 },
      { vehicle_id: '4', reference: 'AA13-0003', brand_name: 'Peugeot', model_name: '208', year: 2022, status: 'available', views: 740, leads: 8 },
      { vehicle_id: '5', reference: 'AA13-0007', brand_name: 'Volkswagen', model_name: 'Golf', year: 2021, status: 'reserved', views: 610, leads: 7 },
    ],
    top_by_leads: isContentOnly
      ? []
      : [
          { vehicle_id: '1', reference: 'AA13-0001', brand_name: 'Renault', model_name: 'Clio', year: 2023, status: 'available', views: 1240, leads: 18 },
          { vehicle_id: '2', reference: 'AA13-0005', brand_name: 'Hyundai', model_name: 'Tucson', year: 2022, status: 'available', views: 980, leads: 11 },
          { vehicle_id: '3', reference: 'AA13-0012', brand_name: 'Mercedes-Benz', model_name: 'GLC', year: 2024, status: 'available', views: 865, leads: 9 },
          { vehicle_id: '4', reference: 'AA13-0003', brand_name: 'Peugeot', model_name: '208', year: 2022, status: 'available', views: 740, leads: 8 },
          { vehicle_id: '5', reference: 'AA13-0007', brand_name: 'Volkswagen', model_name: 'Golf', year: 2021, status: 'reserved', views: 610, leads: 7 },
        ],
    activity:
      role === 'owner' || role === 'admin'
        ? [
            {
              id: 'a1',
              created_at: new Date(Date.now() - 12 * 60_000).toISOString(),
              entity: 'leads',
              action: 'insert',
              channel: 'app',
              actor_name: null,
              reference: 'D-000042',
              label: null,
              subject_name: null,
              status_before: null,
              status_after: 'new',
              role_before: null,
              role_after: null,
              active_after: null,
            },
            {
              id: 'a2',
              created_at: new Date(Date.now() - 60 * 60_000).toISOString(),
              entity: 'vehicles',
              action: 'update',
              channel: 'app',
              actor_name: 'Younes B.',
              reference: 'AA13-0007',
              label: 'Volkswagen Golf 2021',
              subject_name: null,
              status_before: 'available',
              status_after: 'reserved',
              role_before: null,
              role_after: null,
              active_after: null,
            },
            {
              id: 'a3',
              created_at: new Date(Date.now() - 4 * 60 * 60_000).toISOString(),
              entity: 'profiles',
              action: 'set_role',
              channel: 'app',
              actor_name: 'Younes B.',
              reference: null,
              label: null,
              subject_name: 'Karim S.',
              status_before: null,
              status_after: null,
              role_before: 'content',
              role_after: 'sales',
              active_after: true,
            },
          ]
        : [],
    content: {
      videos_published: 3,
      videos_featured: 2,
      testimonials_published: 0,
      banners_active: 1,
    },
  }
}
