import { whatsappUrl } from '@/lib/whatsapp'
import type { AppointmentStatus, Lang, LeadSource, LeadStatus, LostReason } from '@/types/database'

export const LEAD_STATUSES: LeadStatus[] = [
  'new',
  'contacted',
  'negotiating',
  'test_drive_scheduled',
  'reserved',
  'converted',
  'lost',
]

export const LOST_REASONS: LostReason[] = ['price', 'bought_elsewhere', 'no_answer', 'financing', 'other']

export const LEAD_SOURCES: LeadSource[] = ['tiktok', 'instagram', 'facebook', 'whatsapp', 'google', 'direct', 'other']

export const STATUS_BADGE_VARIANT: Record<LeadStatus, 'new' | 'used' | 'available' | 'reserved' | 'sold' | 'neutral'> = {
  new: 'new',
  contacted: 'used',
  negotiating: 'used',
  test_drive_scheduled: 'reserved',
  reserved: 'reserved',
  converted: 'available',
  lost: 'sold',
}

export const APPT_BADGE_VARIANT: Record<AppointmentStatus, 'new' | 'used' | 'available' | 'reserved' | 'sold' | 'neutral'> = {
  requested: 'new',
  confirmed: 'available',
  done: 'used',
  no_show: 'sold',
  cancelled: 'neutral',
}

export function isFollowUpDueOrOverdue(followUpAt: string | null, status: LeadStatus): boolean {
  if (!followUpAt || status === 'converted' || status === 'lost') return false
  const endToday = new Date()
  endToday.setHours(23, 59, 59, 999)
  return new Date(followUpAt).getTime() <= endToday.getTime()
}

export function isFollowUpOverdue(followUpAt: string | null, status: LeadStatus): boolean {
  if (!followUpAt || status === 'converted' || status === 'lost') return false
  return new Date(followUpAt).getTime() < Date.now()
}

export function buildCustomerWhatsappUrl(params: {
  phone: string | null | undefined
  customerName: string | null | undefined
  vehicleLabel: string | null
  vehicleRef: string | null
  lang: Lang
}): string | null {
  if (!params.phone) return null
  const vehicle = [params.vehicleLabel, params.vehicleRef ? `(${params.vehicleRef})` : null].filter(Boolean).join(' ')
  const text =
    params.lang === 'ar'
      ? `مرحبًا ${params.customerName ?? ''}، بخصوص طلبكم لدى ALLIANCE AUTO 13${vehicle ? ` حول ${vehicle}` : ''}.`
      : `Bonjour ${params.customerName ?? ''}, suite à votre demande chez ALLIANCE AUTO 13${vehicle ? ` concernant ${vehicle}` : ''}.`
  return whatsappUrl(params.phone, text.trim())
}
