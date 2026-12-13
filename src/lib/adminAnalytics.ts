import { buildCsv } from '@/lib/csvExport'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { LeadSource, LeadType, OwnershipFilter, OwnershipType, StaffRole } from '@/types/database'

export interface AnalyticsTopVehicle {
  vehicle_id: string
  reference: string
  brand_name: string
  model_name: string | null
  year: number | null
  ownership_type?: OwnershipType | null
  commission_earned_dzd?: number | null
  views: number
  contacts: number
  leads: number
  conversion_rate: number
}

export interface AnalyticsReport {
  role: StaffRole
  ownership_filter?: OwnershipFilter
  period: { start: string; end: string }
  kpis: {
    sessions: number
    vehicle_views: number
    whatsapp_clicks: number
    phone_clicks: number
    leads_total: number
    test_drive_requests: number
    leads_converted: number
    declared_sales_dzd: number
    consignment_commissions_dzd?: number
    consignment_commissions_settled_dzd?: number
    consignment_commissions_pending_dzd?: number
    conversion_rate: number
    avg_first_response_min: number | null
  }
  funnel: {
    vehicle_views: number
    contact_actions: number
    leads: number
    contacted: number
    converted: number
  }
  forms_by_type: { type: LeadType; value: number }[]
  leads_by_source: { source: LeadSource; value: number; converted: number }[]
  top_vehicles: AnalyticsTopVehicle[]
}

const useDevStore = import.meta.env.DEV && !isSupabaseConfigured

export async function fetchAdminAnalyticsReport(
  role: StaffRole,
  startIso: string,
  endIso: string,
  ownershipFilter: OwnershipFilter = 'all',
): Promise<AnalyticsReport> {
  if (useDevStore) {
    return (await import('@/lib/dev/adminPhase8Store')).devAnalyticsReport(role, startIso, endIso, ownershipFilter)
  }
  if (!supabase) {
    return {
      role,
      ownership_filter: ownershipFilter,
      period: { start: startIso, end: endIso },
      kpis: {
        sessions: 0,
        vehicle_views: 0,
        whatsapp_clicks: 0,
        phone_clicks: 0,
        leads_total: 0,
        test_drive_requests: 0,
        leads_converted: 0,
        declared_sales_dzd: 0,
        consignment_commissions_dzd: 0,
        consignment_commissions_settled_dzd: 0,
        consignment_commissions_pending_dzd: 0,
        conversion_rate: 0,
        avg_first_response_min: null,
      },
      funnel: { vehicle_views: 0, contact_actions: 0, leads: 0, contacted: 0, converted: 0 },
      forms_by_type: [],
      leads_by_source: [],
      top_vehicles: [],
    }
  }

  const { data, error } = await supabase.rpc('admin_analytics_report', {
    p_start: startIso,
    p_end: endIso,
    p_ownership: ownershipFilter,
  })
  if (error) throw error
  return data as unknown as AnalyticsReport
}

export function buildAnalyticsCsv(report: AnalyticsReport, includeCrmColumns: boolean): string {
  const includeConsignmentFinancials = report.role === 'owner' || report.role === 'admin'
  const headers = [
    'Section',
    'Label',
    'Reference',
    ...(includeCrmColumns ? ['Origine'] : []),
    'Views',
    'Contacts',
    ...(includeCrmColumns ? ['Leads', 'Converted', 'Declared_Sales_DZD'] : []),
    ...(includeConsignmentFinancials ? ['Commission (DA)'] : []),
    'Conversion_Rate_Pct',
  ]

  const rows: (string | number | null)[][] = [
    [
      'KPI',
      'Period Summary',
      `${report.period.start.slice(0, 10)}..${report.period.end.slice(0, 10)}`,
      ...(includeCrmColumns ? [report.ownership_filter ?? 'all'] : []),
      report.kpis.vehicle_views,
      report.kpis.whatsapp_clicks + report.kpis.phone_clicks,
      ...(includeCrmColumns ? [report.kpis.leads_total, report.kpis.leads_converted, report.kpis.declared_sales_dzd] : []),
      ...(includeConsignmentFinancials ? [report.kpis.consignment_commissions_dzd ?? 0] : []),
      report.kpis.conversion_rate,
    ],
  ]

  if (includeCrmColumns) {
    for (const src of report.leads_by_source) {
      rows.push([
        'Source',
        src.source,
        '',
        '',
        '',
        '',
        src.value,
        src.converted,
        '',
        ...(includeConsignmentFinancials ? [''] : []),
        '',
      ])
    }
  }

  for (const v of report.top_vehicles) {
    const originLabel =
      v.ownership_type === 'consignment' ? 'Dépôt-vente' : v.ownership_type === 'own_stock' ? 'Stock showroom' : ''
    rows.push([
      'Vehicle',
      [v.brand_name, v.model_name, v.year].filter(Boolean).join(' '),
      v.reference,
      ...(includeCrmColumns ? [originLabel] : []),
      v.views,
      v.contacts,
      ...(includeCrmColumns ? [v.leads, '', ''] : []),
      ...(includeConsignmentFinancials ? [v.commission_earned_dzd ?? ''] : []),
      v.conversion_rate,
    ])
  }

  return buildCsv(headers, rows)
}
