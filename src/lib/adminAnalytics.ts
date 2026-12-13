import { buildCsv } from '@/lib/csvExport'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { LeadSource, LeadType, StaffRole } from '@/types/database'

export interface AnalyticsTopVehicle {
  vehicle_id: string
  reference: string
  brand_name: string
  model_name: string | null
  year: number | null
  views: number
  contacts: number
  leads: number
  conversion_rate: number
}

export interface AnalyticsReport {
  role: StaffRole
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

export async function fetchAdminAnalyticsReport(role: StaffRole, startIso: string, endIso: string): Promise<AnalyticsReport> {
  if (useDevStore) {
    return (await import('@/lib/dev/adminPhase8Store')).devAnalyticsReport(role, startIso, endIso)
  }
  if (!supabase) {
    return {
      role,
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
        conversion_rate: 0,
        avg_first_response_min: null,
      },
      funnel: { vehicle_views: 0, contact_actions: 0, leads: 0, contacted: 0, converted: 0 },
      forms_by_type: [],
      leads_by_source: [],
      top_vehicles: [],
    }
  }

  const { data, error } = await supabase.rpc('admin_analytics_report', { p_start: startIso, p_end: endIso })
  if (error) throw error
  return data as unknown as AnalyticsReport
}

export function buildAnalyticsCsv(report: AnalyticsReport, includeCrmColumns: boolean): string {
  const headers = [
    'Section',
    'Label',
    'Reference',
    'Views',
    'Contacts',
    ...(includeCrmColumns ? ['Leads', 'Converted', 'Declared_Sales_DZD'] : []),
    'Conversion_Rate_Pct',
  ]

  const rows: (string | number | null)[][] = [
    [
      'KPI',
      'Period Summary',
      `${report.period.start.slice(0, 10)}..${report.period.end.slice(0, 10)}`,
      report.kpis.vehicle_views,
      report.kpis.whatsapp_clicks + report.kpis.phone_clicks,
      ...(includeCrmColumns ? [report.kpis.leads_total, report.kpis.leads_converted, report.kpis.declared_sales_dzd] : []),
      report.kpis.conversion_rate,
    ],
  ]

  if (includeCrmColumns) {
    for (const src of report.leads_by_source) {
      rows.push(['Source', src.source, '', '', '', src.value, src.converted, '', ''])
    }
  }

  for (const v of report.top_vehicles) {
    rows.push([
      'Vehicle',
      [v.brand_name, v.model_name, v.year].filter(Boolean).join(' '),
      v.reference,
      v.views,
      v.contacts,
      ...(includeCrmColumns ? [v.leads, '', ''] : []),
      v.conversion_rate,
    ])
  }

  return buildCsv(headers, rows)
}
