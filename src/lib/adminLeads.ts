import { enqueueOfflineMutation, isNavigatorOffline, isNetworkOfflineError } from '@/lib/offlineQueue'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type {
  AdminAppointmentSummaryRow,
  AdminLeadSummaryRow,
  AppointmentSlot,
  AppointmentStatus,
  LeadStatus,
  LostReason,
  StaffRole,
} from '@/types/database'

export interface CrmStaffMember {
  id: string
  full_name: string | null
  role: StaffRole
}

export interface LeadTimelineItem {
  id: string
  created_at: string
  kind: 'note' | 'status' | 'appointment'
  actor_name: string | null
  channel: 'app' | 'telegram' | 'system'
  body: string | null
  status_before: string | null
  status_after: string | null
  lost_reason: string | null
  final_price_dzd: number | null
  appointment_status: AppointmentStatus | null
  starts_at: string | null
  slot: AppointmentSlot | null
}

export interface LeadDetailData {
  lead: AdminLeadSummaryRow
  timeline: LeadTimelineItem[]
  customerHistory: AdminLeadSummaryRow[]
}

export interface UpdateLeadStatusParams {
  leadId: string
  status: LeadStatus
  lostReason?: LostReason | null
  finalPriceDzd?: number | null
  depositDzd?: number | null
  reservationExpiresAt?: string | null
}

const useDevStore = import.meta.env.DEV && !isSupabaseConfigured
const devStore = () => import('@/lib/dev/adminLeadsStore')

export async function fetchAdminLeads(role: StaffRole, userId: string): Promise<AdminLeadSummaryRow[]> {
  if (useDevStore) return (await devStore()).devListLeads(role, userId)
  if (!supabase) return []
  const { data, error } = await supabase
    .from('admin_leads_staff_view')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function fetchCrmStaff(): Promise<CrmStaffMember[]> {
  if (useDevStore) return (await devStore()).devListStaff()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('is_active', true)
    .in('role', ['owner', 'admin', 'sales'])
    .order('full_name')
  if (error) throw error
  return data ?? []
}

export async function fetchLeadDetail(role: StaffRole, userId: string, leadId: string): Promise<LeadDetailData | null> {
  if (useDevStore) return (await devStore()).devGetLeadDetail(role, userId, leadId)
  if (!supabase) return null

  const { data: lead, error } = await supabase.from('admin_leads_staff_view').select('*').eq('id', leadId).maybeSingle()
  if (error) throw error
  if (!lead) return null

  const [timelineRes, historyRes] = await Promise.all([
    supabase.rpc('admin_lead_timeline', { p_lead_id: leadId }),
    lead.customer_id
      ? supabase
          .from('admin_leads_staff_view')
          .select('*')
          .eq('customer_id', lead.customer_id)
          .neq('id', lead.id)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as AdminLeadSummaryRow[], error: null }),
  ])

  if (timelineRes.error) throw timelineRes.error
  if (historyRes.error) throw historyRes.error

  return {
    lead,
    timeline: (timelineRes.data as unknown as LeadTimelineItem[]) ?? [],
    customerHistory: historyRes.data ?? [],
  }
}

export async function updateLeadStatusDirect(role: StaffRole, userId: string, params: UpdateLeadStatusParams): Promise<void> {
  if (useDevStore) return (await devStore()).devUpdateLeadStatus(role, userId, params)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_update_lead_status', {
    p_lead_id: params.leadId,
    p_status: params.status,
    p_lost_reason: params.lostReason ?? null,
    p_final_price_dzd: params.finalPriceDzd ?? null,
    p_deposit_dzd: params.depositDzd ?? null,
    p_reservation_expires_at: params.reservationExpiresAt ?? null,
  })
  if (error) throw error
}

export async function updateLeadStatus(role: StaffRole, userId: string, params: UpdateLeadStatusParams): Promise<void> {
  if (isNavigatorOffline()) {
    await enqueueOfflineMutation('update_lead_status', params)
    return
  }
  try {
    await updateLeadStatusDirect(role, userId, params)
  } catch (err) {
    if (isNetworkOfflineError(err)) {
      await enqueueOfflineMutation('update_lead_status', params)
      return
    }
    throw err
  }
}

export async function assignLead(role: StaffRole, userId: string, leadId: string, assigneeId: string | null): Promise<void> {
  if (useDevStore) return (await devStore()).devAssignLead(role, userId, leadId, assigneeId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('leads').update({ assigned_to: assigneeId }).eq('id', leadId)
  if (error) throw error
}

export async function updateLeadFollowUp(role: StaffRole, userId: string, leadId: string, followUpAt: string | null): Promise<void> {
  if (useDevStore) return (await devStore()).devSetFollowUp(role, userId, leadId, followUpAt)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('leads').update({ follow_up_at: followUpAt }).eq('id', leadId)
  if (error) throw error
}

export async function addLeadNoteDirect(role: StaffRole, userId: string, leadId: string, body: string): Promise<void> {
  if (useDevStore) return (await devStore()).devAddLeadNote(role, userId, leadId, body)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('lead_notes').insert({
    lead_id: leadId,
    author_id: userId,
    body: body.trim(),
    via: 'app',
  })
  if (error) throw error
}

export async function addLeadNote(role: StaffRole, userId: string, leadId: string, body: string): Promise<void> {
  if (isNavigatorOffline()) {
    await enqueueOfflineMutation('add_lead_note', { leadId, body })
    return
  }
  try {
    await addLeadNoteDirect(role, userId, leadId, body)
  } catch (err) {
    if (isNetworkOfflineError(err)) {
      await enqueueOfflineMutation('add_lead_note', { leadId, body })
      return
    }
    throw err
  }
}

export async function fetchAdminAppointments(role: StaffRole, userId: string): Promise<AdminAppointmentSummaryRow[]> {
  if (useDevStore) return (await devStore()).devListAppointments(role, userId)
  if (!supabase) return []
  const { data, error } = await supabase.from('admin_appointments_summary').select('*').order('starts_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function scheduleAppointment(params: {
  role: StaffRole
  userId: string
  leadId: string
  vehicleId: string | null
  startsAt: string
  slot: AppointmentSlot
}): Promise<void> {
  if (useDevStore) return (await devStore()).devScheduleAppointment(params.role, params.userId, params.leadId, params.startsAt, params.slot)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error: insErr } = await supabase.from('appointments').insert({
    lead_id: params.leadId,
    vehicle_id: params.vehicleId,
    starts_at: params.startsAt,
    slot: params.slot,
    status: 'confirmed',
    staff_id: params.userId,
  })
  if (insErr) throw insErr
  await updateLeadStatus(params.role, params.userId, { leadId: params.leadId, status: 'test_drive_scheduled' })
}

export async function updateAppointmentStatus(
  role: StaffRole,
  userId: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<void> {
  if (useDevStore) return (await devStore()).devUpdateAppointmentStatus(role, userId, appointmentId, status)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_update_appointment_status', {
    p_appointment_id: appointmentId,
    p_status: status,
  })
  if (error) throw error
}

export async function convertIntakeToVehicle(
  role: StaffRole,
  userId: string,
  leadId: string,
): Promise<{ vehicle_id: string; reference: string }> {
  if (useDevStore) return (await devStore()).devConvertIntakeToVehicle(role, userId, leadId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.rpc('admin_convert_intake_to_vehicle', { p_lead_id: leadId })
  if (error) throw error
  return data as unknown as { vehicle_id: string; reference: string }
}
