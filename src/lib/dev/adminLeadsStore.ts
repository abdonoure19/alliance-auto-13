// DEV ONLY — stateful in-memory CRM store when Supabase is not configured.
// Loaded dynamically via `import.meta.env.DEV && !isSupabaseConfigured`; never bundled in `dist/`.
import type {
  CrmStaffMember,
  LeadDetailData,
  LeadTimelineItem,
  UpdateLeadStatusParams,
} from '@/lib/adminLeads'
import type {
  AdminAppointmentSummaryRow,
  AdminLeadSummaryRow,
  AppointmentSlot,
  AppointmentStatus,
  StaffRole,
} from '@/types/database'

import { devChangeStatus, devGetFormOptions, devListVehicles, devSaveVehicleDraft, devUpsertSellerCustomer } from './adminVehiclesStore'

const SALES_1_ID = '00000000-0000-4000-8000-000000000003'
const SALES_2_ID = '00000000-0000-4000-8000-000000000099'
const OWNER_ID = '00000000-0000-4000-8000-000000000001'
const ADMIN_ID = '00000000-0000-4000-8000-000000000002'

const DEV_STAFF: CrmStaffMember[] = [
  { id: OWNER_ID, full_name: 'Younes B.', role: 'owner' },
  { id: ADMIN_ID, full_name: 'Nadia M.', role: 'admin' },
  { id: SALES_1_ID, full_name: 'Karim S.', role: 'sales' },
  { id: SALES_2_ID, full_name: 'Samir R.', role: 'sales' },
]

interface CrmState {
  leads: AdminLeadSummaryRow[]
  appointments: AdminAppointmentSummaryRow[]
  timelineByLead: Map<string, LeadTimelineItem[]>
  initialized: boolean
}

const state: CrmState = {
  leads: [],
  appointments: [],
  timelineByLead: new Map(),
  initialized: false,
}

function isoHoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString()
}

function isoDayOffsetAt(days: number, hour: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

async function ensureSeeded(): Promise<CrmState> {
  if (state.initialized) return state
  state.initialized = true
  const vehicles = await devListVehicles()
  const v0 = vehicles[0]
  const v1 = vehicles[1] ?? v0
  const v2 = vehicles[2] ?? v0
  const v3 = vehicles[3] ?? v0

  const cust1 = '00000000-0000-4000-8000-000000001001'
  const cust2 = '00000000-0000-4000-8000-000000001002'
  const cust3 = '00000000-0000-4000-8000-000000001003'
  const cust4 = '00000000-0000-4000-8000-000000001004'
  const cust5 = '00000000-0000-4000-8000-000000001005'

  const lead1 = '00000000-0000-4000-8000-000000002001'
  const lead2 = '00000000-0000-4000-8000-000000002002'
  const lead3 = '00000000-0000-4000-8000-000000002003'
  const lead4 = '00000000-0000-4000-8000-000000002004'
  const lead5 = '00000000-0000-4000-8000-000000002005'
  const lead6 = '00000000-0000-4000-8000-000000002006'
  const lead7 = '00000000-0000-4000-8000-000000002007'
  const cust6 = '00000000-0000-4000-8000-000000001006'

  state.leads = [
    {
      id: lead1,
      reference: 'D-000041',
      customer_id: cust1,
      customer_name: 'Amine Benali',
      customer_phone: '+213555123456',
      customer_wilaya: '13',
      vehicle_id: v0.id,
      vehicle_reference: v0.reference,
      vehicle_slug: v0.slug,
      vehicle_brand: v0.brand_name,
      vehicle_model: v0.model_name,
      vehicle_year: v0.year,
      vehicle_status: v0.status,
      vehicle_price_dzd: v0.price_dzd,
      vehicle_price_type: v0.price_type,
      vehicle_cover_path: v0.cover_path,
      type: 'test_drive',
      source: 'tiktok',
      utm: { utm_source: 'tiktok', utm_campaign: 'clio-promo' },
      message: 'Je souhaite réserver un essai demain matin.',
      language: 'fr',
      status: 'new',
      lost_reason: null,
      assigned_to: null,
      assigned_name: null,
      follow_up_at: isoHoursFromNow(-3), // overdue today
      final_price_dzd: null,
      first_contacted_at: null,
      converted_at: null,
      created_at: isoHoursFromNow(-5),
      updated_at: isoHoursFromNow(-5),
      notes_count: 1,
    },
    {
      id: lead2,
      reference: 'D-000042',
      customer_id: cust1, // Same customer (2 inquiries for customer history test!)
      customer_name: 'Amine Benali',
      customer_phone: '+213555123456',
      customer_wilaya: '13',
      vehicle_id: v1.id,
      vehicle_reference: v1.reference,
      vehicle_slug: v1.slug,
      vehicle_brand: v1.brand_name,
      vehicle_model: v1.model_name,
      vehicle_year: v1.year,
      vehicle_status: v1.status,
      vehicle_price_dzd: v1.price_dzd,
      vehicle_price_type: v1.price_type,
      vehicle_cover_path: v1.cover_path,
      type: 'info',
      source: 'instagram',
      utm: { utm_source: 'instagram', utm_medium: 'story' },
      message: 'Le prix est-il négociable ?',
      language: 'fr',
      status: 'contacted',
      lost_reason: null,
      assigned_to: SALES_1_ID,
      assigned_name: 'Karim S.',
      follow_up_at: isoHoursFromNow(2),
      final_price_dzd: null,
      first_contacted_at: isoHoursFromNow(-26),
      converted_at: null,
      created_at: isoHoursFromNow(-28),
      updated_at: isoHoursFromNow(-10),
      notes_count: 1,
    },
    {
      id: lead3,
      reference: 'D-000043',
      customer_id: cust2,
      customer_name: 'Sofiane Khelifi',
      customer_phone: '+213661987654',
      customer_wilaya: '16',
      vehicle_id: v2.id,
      vehicle_reference: v2.reference,
      vehicle_slug: v2.slug,
      vehicle_brand: v2.brand_name,
      vehicle_model: v2.model_name,
      vehicle_year: v2.year,
      vehicle_status: v2.status,
      vehicle_price_dzd: v2.price_dzd,
      vehicle_price_type: v2.price_type,
      vehicle_cover_path: v2.cover_path,
      type: 'purchase',
      source: 'whatsapp',
      utm: {},
      message: 'Disponible pour visite cette semaine.',
      language: 'ar',
      status: 'negotiating',
      lost_reason: null,
      assigned_to: SALES_1_ID,
      assigned_name: 'Karim S.',
      follow_up_at: isoDayOffsetAt(1, 10),
      final_price_dzd: null,
      first_contacted_at: isoHoursFromNow(-44),
      converted_at: null,
      created_at: isoHoursFromNow(-48),
      updated_at: isoHoursFromNow(-12),
      notes_count: 1,
    },
    {
      id: lead4,
      reference: 'D-000044',
      customer_id: cust3,
      customer_name: 'Meriem Boudiaf',
      customer_phone: '+213770112233',
      customer_wilaya: '31',
      vehicle_id: v3.id,
      vehicle_reference: v3.reference,
      vehicle_slug: v3.slug,
      vehicle_brand: v3.brand_name,
      vehicle_model: v3.model_name,
      vehicle_year: v3.year,
      vehicle_status: v3.status,
      vehicle_price_dzd: v3.price_dzd,
      vehicle_price_type: v3.price_type,
      vehicle_cover_path: v3.cover_path,
      type: 'test_drive',
      source: 'google',
      utm: { utm_source: 'google', utm_medium: 'organic' },
      message: 'Essai routier souhaité pour jeudi.',
      language: 'fr',
      status: 'test_drive_scheduled',
      lost_reason: null,
      assigned_to: SALES_2_ID, // Assigned to ANOTHER sales user -> hidden from Karim S. (SALES_1_ID)!
      assigned_name: 'Samir R.',
      follow_up_at: null,
      final_price_dzd: null,
      first_contacted_at: isoHoursFromNow(-30),
      converted_at: null,
      created_at: isoHoursFromNow(-36),
      updated_at: isoHoursFromNow(-6),
      notes_count: 0,
    },
    {
      id: lead5,
      reference: 'D-000045',
      customer_id: cust4,
      customer_name: 'Yacine Mansouri',
      customer_phone: '+213550445566',
      customer_wilaya: '13',
      vehicle_id: v1.id,
      vehicle_reference: v1.reference,
      vehicle_slug: v1.slug,
      vehicle_brand: v1.brand_name,
      vehicle_model: v1.model_name,
      vehicle_year: v1.year,
      vehicle_status: v1.status,
      vehicle_price_dzd: v1.price_dzd,
      vehicle_price_type: v1.price_type,
      vehicle_cover_path: v1.cover_path,
      type: 'purchase',
      source: 'direct',
      utm: {},
      message: null,
      language: 'fr',
      status: 'converted',
      lost_reason: null,
      assigned_to: SALES_1_ID,
      assigned_name: 'Karim S.',
      follow_up_at: null,
      final_price_dzd: 4_150_000,
      first_contacted_at: isoHoursFromNow(-116),
      converted_at: isoHoursFromNow(-72),
      created_at: isoHoursFromNow(-120),
      updated_at: isoHoursFromNow(-72),
      notes_count: 0,
    },
    {
      id: lead6,
      reference: 'D-000046',
      customer_id: cust5,
      customer_name: 'Nabil Zerrouki',
      customer_phone: '+213662334455',
      customer_wilaya: '25',
      vehicle_id: v0.id,
      vehicle_reference: v0.reference,
      vehicle_slug: v0.slug,
      vehicle_brand: v0.brand_name,
      vehicle_model: v0.model_name,
      vehicle_year: v0.year,
      vehicle_status: v0.status,
      vehicle_price_dzd: v0.price_dzd,
      vehicle_price_type: v0.price_type,
      vehicle_cover_path: v0.cover_path,
      type: 'info',
      source: 'facebook',
      utm: { utm_source: 'facebook' },
      message: 'Budget max 350 millions.',
      language: 'fr',
      status: 'lost',
      lost_reason: 'price',
      assigned_to: SALES_2_ID,
      assigned_name: 'Samir R.',
      follow_up_at: null,
      final_price_dzd: null,
      first_contacted_at: isoHoursFromNow(-90),
      converted_at: null,
      created_at: isoHoursFromNow(-96),
      updated_at: isoHoursFromNow(-80),
      notes_count: 0,
    },
    {
      id: lead7,
      reference: 'D-000047',
      customer_id: cust6,
      customer_name: 'Walid Benmansour',
      customer_phone: '+213554778899',
      customer_wilaya: '13',
      vehicle_id: null,
      vehicle_reference: null,
      vehicle_slug: null,
      vehicle_brand: null,
      vehicle_model: null,
      vehicle_year: null,
      vehicle_status: null,
      vehicle_price_dzd: null,
      vehicle_price_type: null,
      vehicle_cover_path: null,
      type: 'consignment_intake',
      source: 'tiktok',
      utm: { utm_source: 'tiktok', utm_campaign: 'depot-vente' },
      message: 'Véhicule très propre, entretien maison, disponible pour shooting.',
      language: 'fr',
      status: 'new',
      lost_reason: null,
      assigned_to: null,
      assigned_name: null,
      follow_up_at: null,
      final_price_dzd: null,
      first_contacted_at: null,
      converted_at: null,
      created_at: isoHoursFromNow(-2),
      updated_at: isoHoursFromNow(-2),
      notes_count: 0,
      intake_vehicle: {
        brand_name: 'Volkswagen',
        model_name: 'Golf',
        version: '8 GTD',
        year: 2022,
        mileage_km: 38000,
        fuel: 'diesel',
        transmission: 'automatique',
        desired_net_price_dzd: 6_400_000,
        condition: 'used',
        notes: 'Véhicule très propre, entretien maison, disponible pour shooting.',
      },
    },
  ]

  state.appointments = [
    {
      id: '00000000-0000-4000-8000-000000003001',
      lead_id: lead1,
      lead_reference: 'D-000041',
      lead_status: 'new',
      lead_assigned_to: null,
      customer_name: 'Amine Benali',
      customer_phone: '+213555123456',
      vehicle_id: v0.id,
      vehicle_reference: v0.reference,
      vehicle_brand: v0.brand_name,
      vehicle_model: v0.model_name,
      vehicle_year: v0.year,
      starts_at: isoDayOffsetAt(0, 10),
      slot: 'morning',
      status: 'requested',
      staff_id: null,
      staff_name: null,
      created_at: isoHoursFromNow(-5),
      updated_at: isoHoursFromNow(-5),
    },
    {
      id: '00000000-0000-4000-8000-000000003002',
      lead_id: lead4,
      lead_reference: 'D-000044',
      lead_status: 'test_drive_scheduled',
      lead_assigned_to: SALES_2_ID,
      customer_name: 'Meriem Boudiaf',
      customer_phone: '+213770112233',
      vehicle_id: v3.id,
      vehicle_reference: v3.reference,
      vehicle_brand: v3.brand_name,
      vehicle_model: v3.model_name,
      vehicle_year: v3.year,
      starts_at: isoDayOffsetAt(1, 14),
      slot: 'afternoon',
      status: 'confirmed',
      staff_id: SALES_2_ID,
      staff_name: 'Samir R.',
      created_at: isoHoursFromNow(-36),
      updated_at: isoHoursFromNow(-6),
    },
  ]

  state.timelineByLead.set(lead1, [
    {
      id: 't1',
      created_at: isoHoursFromNow(-5),
      kind: 'status',
      actor_name: null,
      channel: 'app',
      body: null,
      status_before: null,
      status_after: 'new',
      lost_reason: null,
      final_price_dzd: null,
      appointment_status: null,
      starts_at: null,
      slot: null,
    },
    {
      id: 't2',
      created_at: isoHoursFromNow(-4),
      kind: 'appointment',
      actor_name: null,
      channel: 'app',
      body: null,
      status_before: null,
      status_after: null,
      lost_reason: null,
      final_price_dzd: null,
      appointment_status: 'requested',
      starts_at: isoDayOffsetAt(0, 10),
      slot: 'morning',
    },
  ])

  state.timelineByLead.set(lead2, [
    {
      id: 't3',
      created_at: isoHoursFromNow(-28),
      kind: 'status',
      actor_name: null,
      channel: 'app',
      body: null,
      status_before: null,
      status_after: 'new',
      lost_reason: null,
      final_price_dzd: null,
      appointment_status: null,
      starts_at: null,
      slot: null,
    },
    {
      id: 't4',
      created_at: isoHoursFromNow(-12),
      kind: 'note',
      actor_name: 'Karim S.',
      channel: 'app',
      body: 'Client intéressé, souhaite comparer avec la Clio.',
      status_before: null,
      status_after: null,
      lost_reason: null,
      final_price_dzd: null,
      appointment_status: null,
      starts_at: null,
      slot: null,
    },
  ])

  return state
}

function canSeeLead(role: StaffRole, userId: string, lead: AdminLeadSummaryRow): boolean {
  if (role === 'owner' || role === 'admin') return true
  if (role === 'sales') return lead.assigned_to === userId || lead.assigned_to === null
  return false
}

export async function devListLeads(role: StaffRole, userId: string): Promise<AdminLeadSummaryRow[]> {
  const s = await ensureSeeded()
  return s.leads.filter((l) => canSeeLead(role, userId, l)).map((l) => ({ ...l }))
}

export async function devListStaff(): Promise<CrmStaffMember[]> {
  return [...DEV_STAFF]
}

export async function devGetLeadDetail(role: StaffRole, userId: string, leadId: string): Promise<LeadDetailData | null> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead || !canSeeLead(role, userId, lead)) return null
  const timeline = [...(s.timelineByLead.get(leadId) ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
  const customerHistory = s.leads
    .filter((l) => l.customer_id && l.customer_id === lead.customer_id && l.id !== lead.id && canSeeLead(role, userId, l))
    .map((l) => ({ ...l }))
  return { lead: { ...lead }, timeline, customerHistory }
}

export async function devUpdateLeadStatus(role: StaffRole, userId: string, params: UpdateLeadStatusParams): Promise<void> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === params.leadId)
  if (!lead || !canSeeLead(role, userId, lead)) throw new Error('forbidden')
  if (params.status === 'lost' && !params.lostReason) throw new Error('lost_reason_required')

  const prevStatus = lead.status
  const now = new Date().toISOString()
  lead.status = params.status
  lead.lost_reason = params.status === 'lost' ? (params.lostReason ?? null) : null
  if (params.status === 'converted') {
    lead.final_price_dzd = params.finalPriceDzd ?? lead.final_price_dzd
    lead.converted_at = now
  }
  if (role === 'sales' && lead.assigned_to == null) {
    lead.assigned_to = userId
    lead.assigned_name = DEV_STAFF.find((m) => m.id === userId)?.full_name ?? 'Commercial'
  }
  lead.updated_at = now

  if (params.status === 'reserved' && lead.vehicle_id) {
    await devChangeStatus([lead.vehicle_id], 'reserved')
    for (const item of s.leads) {
      if (item.vehicle_id === lead.vehicle_id) item.vehicle_status = 'reserved'
    }
  } else if (params.status === 'converted' && lead.vehicle_id) {
    await devChangeStatus([lead.vehicle_id], 'sold')
    for (const item of s.leads) {
      if (item.vehicle_id === lead.vehicle_id) item.vehicle_status = 'sold'
    }
  }

  const actor = DEV_STAFF.find((m) => m.id === userId)?.full_name ?? null
  const list = s.timelineByLead.get(lead.id) ?? []
  list.unshift({
    id: crypto.randomUUID(),
    created_at: now,
    kind: 'status',
    actor_name: actor,
    channel: 'app',
    body: null,
    status_before: prevStatus,
    status_after: params.status,
    lost_reason: lead.lost_reason,
    final_price_dzd: params.status === 'converted' ? lead.final_price_dzd : null,
    appointment_status: null,
    starts_at: null,
    slot: null,
  })
  s.timelineByLead.set(lead.id, list)
}

export async function devAssignLead(role: StaffRole, userId: string, leadId: string, assigneeId: string | null): Promise<void> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead || !canSeeLead(role, userId, lead)) throw new Error('forbidden')
  if (role === 'sales' && assigneeId !== userId) throw new Error('forbidden')
  lead.assigned_to = assigneeId
  lead.assigned_name = assigneeId ? (DEV_STAFF.find((m) => m.id === assigneeId)?.full_name ?? null) : null
  lead.updated_at = new Date().toISOString()
}

export async function devSetFollowUp(role: StaffRole, userId: string, leadId: string, followUpAt: string | null): Promise<void> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead || !canSeeLead(role, userId, lead)) throw new Error('forbidden')
  lead.follow_up_at = followUpAt
  lead.updated_at = new Date().toISOString()
}

export async function devAddLeadNote(role: StaffRole, userId: string, leadId: string, body: string): Promise<void> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead || !canSeeLead(role, userId, lead)) throw new Error('forbidden')
  const now = new Date().toISOString()
  const actor = DEV_STAFF.find((m) => m.id === userId)?.full_name ?? null
  const list = s.timelineByLead.get(leadId) ?? []
  list.unshift({
    id: crypto.randomUUID(),
    created_at: now,
    kind: 'note',
    actor_name: actor,
    channel: 'app',
    body: body.trim(),
    status_before: null,
    status_after: null,
    lost_reason: null,
    final_price_dzd: null,
    appointment_status: null,
    starts_at: null,
    slot: null,
  })
  s.timelineByLead.set(leadId, list)
  lead.notes_count += 1
}

export async function devListAppointments(role: StaffRole, userId: string): Promise<AdminAppointmentSummaryRow[]> {
  const s = await ensureSeeded()
  return s.appointments
    .filter((a) => {
      if (role === 'owner' || role === 'admin') return true
      if (role === 'sales') return a.lead_assigned_to === userId || a.lead_assigned_to === null
      return false
    })
    .map((a) => ({ ...a }))
}

export async function devScheduleAppointment(
  role: StaffRole,
  userId: string,
  leadId: string,
  startsAt: string,
  slot: AppointmentSlot,
): Promise<void> {
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead || !canSeeLead(role, userId, lead)) throw new Error('forbidden')
  const now = new Date().toISOString()
  const actor = DEV_STAFF.find((m) => m.id === userId)?.full_name ?? null
  s.appointments.push({
    id: crypto.randomUUID(),
    lead_id: lead.id,
    lead_reference: lead.reference,
    lead_status: 'test_drive_scheduled',
    lead_assigned_to: lead.assigned_to ?? userId,
    customer_name: lead.customer_name,
    customer_phone: lead.customer_phone,
    vehicle_id: lead.vehicle_id,
    vehicle_reference: lead.vehicle_reference,
    vehicle_brand: lead.vehicle_brand,
    vehicle_model: lead.vehicle_model,
    vehicle_year: lead.vehicle_year,
    starts_at: startsAt,
    slot,
    status: 'confirmed',
    staff_id: userId,
    staff_name: actor,
    created_at: now,
    updated_at: now,
  })
  lead.status = 'test_drive_scheduled'
  const list = s.timelineByLead.get(leadId) ?? []
  list.unshift({
    id: crypto.randomUUID(),
    created_at: now,
    kind: 'appointment',
    actor_name: actor,
    channel: 'app',
    body: null,
    status_before: null,
    status_after: null,
    lost_reason: null,
    final_price_dzd: null,
    appointment_status: 'confirmed',
    starts_at: startsAt,
    slot,
  })
  s.timelineByLead.set(leadId, list)
}

export async function devUpdateAppointmentStatus(
  role: StaffRole,
  userId: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<void> {
  const s = await ensureSeeded()
  const appt = s.appointments.find((a) => a.id === appointmentId)
  if (!appt) throw new Error('not_found')
  if (role === 'sales' && appt.lead_assigned_to !== userId && appt.lead_assigned_to !== null) throw new Error('forbidden')
  appt.status = status
  appt.updated_at = new Date().toISOString()
  if (status === 'confirmed' && appt.lead_id) {
    const lead = s.leads.find((l) => l.id === appt.lead_id)
    if (lead && (lead.status === 'new' || lead.status === 'contacted' || lead.status === 'negotiating')) {
      lead.status = 'test_drive_scheduled'
    }
  }
}

export async function devConvertIntakeToVehicle(
  role: StaffRole,
  userId: string,
  leadId: string,
): Promise<{ vehicle_id: string; reference: string }> {
  if (role !== 'owner' && role !== 'admin') throw new Error('forbidden')
  const s = await ensureSeeded()
  const lead = s.leads.find((l) => l.id === leadId)
  if (!lead) throw new Error('not_found')
  if (lead.type !== 'consignment_intake') throw new Error('invalid_lead_type')
  if (lead.vehicle_id) throw new Error('already_converted')

  const opts = await devGetFormOptions()
  const iv = lead.intake_vehicle ?? {}
  const brand =
    opts.brands.find((b) => b.id === iv.brand_id) ??
    opts.brands.find((b) => b.name.toLowerCase() === (iv.brand_name ?? '').toLowerCase()) ??
    opts.brands[0]
  const model =
    opts.models.find((m) => m.id === iv.model_id && m.brand_id === brand.id) ??
    opts.models.find((m) => m.brand_id === brand.id && m.name.toLowerCase() === (iv.model_name ?? '').toLowerCase()) ??
    null

  let sellerId: string | null = null
  if (lead.customer_name && lead.customer_phone) {
    const seller = await devUpsertSellerCustomer({
      full_name: lead.customer_name,
      phone: lead.customer_phone,
      wilaya_code: lead.customer_wilaya,
    })
    sellerId = seller.id
  }

  const created = await devSaveVehicleDraft(null, {
    brand_id: brand.id,
    model_id: model?.id ?? null,
    version: model ? (iv.version ?? null) : [iv.model_name, iv.version].filter(Boolean).join(' ') || null,
    year: iv.year ?? null,
    condition: iv.condition ?? 'used',
    mileage_km: iv.mileage_km ?? null,
    fuel: iv.fuel ?? null,
    transmission: iv.transmission ?? null,
    body_type: model?.body_type ?? null,
    wilaya_code: lead.customer_wilaya ?? null,
    status: 'draft',
    ownership_type: 'consignment',
    mandate_status: 'active',
    seller_customer_id: sellerId,
    seller_net_price_dzd: iv.desired_net_price_dzd ?? null,
    commission_type: 'percentage',
    description_fr: lead.language === 'fr' ? (iv.notes ?? lead.message ?? null) : null,
  })

  const now = new Date().toISOString()
  lead.vehicle_id = created.id
  lead.vehicle_reference = created.reference
  lead.vehicle_slug = created.slug
  lead.vehicle_brand = brand.name
  lead.vehicle_model = model?.name ?? null
  lead.vehicle_year = created.year
  lead.vehicle_status = created.status
  lead.status = 'converted'
  lead.converted_at = now
  lead.assigned_to = lead.assigned_to ?? userId
  lead.updated_at = now

  return { vehicle_id: created.id, reference: created.reference }
}

export async function devAddIntakeLead(input: {
  reference: string
  full_name: string
  phone: string
  wilaya_code?: string
  message?: string
  language: 'fr' | 'ar'
  source: AdminLeadSummaryRow['source']
  intake_vehicle: NonNullable<AdminLeadSummaryRow['intake_vehicle']>
}): Promise<void> {
  const s = await ensureSeeded()
  const now = new Date().toISOString()
  s.leads.unshift({
    id: crypto.randomUUID(),
    reference: input.reference,
    customer_id: crypto.randomUUID(),
    customer_name: input.full_name,
    customer_phone: input.phone,
    customer_wilaya: input.wilaya_code ?? null,
    vehicle_id: null,
    vehicle_reference: null,
    vehicle_slug: null,
    vehicle_brand: null,
    vehicle_model: null,
    vehicle_year: null,
    vehicle_status: null,
    vehicle_price_dzd: null,
    vehicle_price_type: null,
    vehicle_cover_path: null,
    type: 'consignment_intake',
    source: input.source,
    utm: {},
    message: input.message ?? null,
    language: input.language,
    status: 'new',
    lost_reason: null,
    assigned_to: null,
    assigned_name: null,
    follow_up_at: null,
    final_price_dzd: null,
    first_contacted_at: null,
    converted_at: null,
    created_at: now,
    updated_at: now,
    notes_count: 0,
    intake_vehicle: input.intake_vehicle,
  })
}
