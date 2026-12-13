import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { BodyType, KpiOverviewRow, LeadSource, OwnershipFilter, OwnershipType, StaffRole, VehicleStatus } from '@/types/database'

export interface TimeSeriesPoint {
  period: string
  value: number
  converted?: number
}

export interface SourceMetric {
  source: LeadSource
  value: number
}

export interface KeyCountMetric<K extends string = string> {
  key: K
  value: number
}

export interface TopVehicleMetric {
  vehicle_id: string
  reference: string
  brand_name: string
  model_name: string | null
  year: number | null
  status: VehicleStatus
  ownership_type?: OwnershipType
  views: number
  leads: number
}

export interface ActivityItem {
  id: string
  created_at: string
  entity: string
  action: string
  channel: 'app' | 'telegram' | 'system'
  actor_name: string | null
  reference: string | null
  label: string | null
  subject_name: string | null
  status_before: string | null
  status_after: string | null
  role_before: string | null
  role_after: string | null
  active_after: boolean | null
}

export interface AdminDashboardData {
  generated_at: string
  ownership_filter?: OwnershipFilter
  kpi: KpiOverviewRow & {
    declared_sales_count_month: number
    consignment_commissions_dzd_month?: number
    consignment_commissions_settled_dzd_month?: number
    consignment_commissions_pending_dzd_month?: number
  }
  views_daily: TimeSeriesPoint[]
  views_monthly: TimeSeriesPoint[]
  leads_daily: TimeSeriesPoint[]
  leads_monthly: TimeSeriesPoint[]
  leads_by_source: SourceMetric[]
  stock_by_status: KeyCountMetric<VehicleStatus>[]
  stock_by_body: KeyCountMetric<BodyType | 'other'>[]
  top_by_views: TopVehicleMetric[]
  top_by_leads: TopVehicleMetric[]
  activity: ActivityItem[]
  content: {
    videos_published: number
    videos_featured: number
    testimonials_published: number
    banners_active: number
  }
}

const EMPTY_DASHBOARD: AdminDashboardData = {
  generated_at: '',
  ownership_filter: 'all',
  kpi: {
    vehicles_total: 0,
    vehicles_available: 0,
    vehicles_reserved: 0,
    vehicles_sold_month: 0,
    leads_new_today: 0,
    leads_uncontacted: 0,
    leads_follow_up_today: 0,
    leads_converted_month: 0,
    declared_sales_dzd_month: 0,
    declared_sales_count_month: 0,
    consignment_commissions_dzd_month: 0,
    consignment_commissions_settled_dzd_month: 0,
    consignment_commissions_pending_dzd_month: 0,
    vehicle_views_7d: 0,
  },
  views_daily: [],
  views_monthly: [],
  leads_daily: [],
  leads_monthly: [],
  leads_by_source: [],
  stock_by_status: [],
  stock_by_body: [],
  top_by_views: [],
  top_by_leads: [],
  activity: [],
  content: {
    videos_published: 0,
    videos_featured: 0,
    testimonials_published: 0,
    banners_active: 0,
  },
}

export async function fetchAdminDashboard(
  role: StaffRole,
  ownershipFilter: OwnershipFilter = 'all',
): Promise<AdminDashboardData> {
  if (import.meta.env.DEV && !isSupabaseConfigured) {
    const { buildDevDashboard } = await import('@/lib/dev/adminDemo')
    return buildDevDashboard(role, ownershipFilter)
  }
  if (!supabase) return EMPTY_DASHBOARD
  const { data, error } = await supabase.rpc('admin_dashboard', { p_ownership: ownershipFilter })
  if (error) throw error
  return (data as unknown as AdminDashboardData) ?? EMPTY_DASHBOARD
}
