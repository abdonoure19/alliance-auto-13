import type { Lang } from '@/types/database'

export type LeadFormType = 'test_drive' | 'purchase' | 'info' | 'notify' | 'contact'

/** Payload sent to the `submit-lead` Edge Function (phase 4). Never inserted from the browser. */
export interface LeadPayload {
  type: LeadFormType
  /** Absent for the general contact form */
  vehicle_id?: string
  full_name: string
  phone: string
  message?: string
  preferred_date?: string
  preferred_slot?: 'morning' | 'afternoon'
  wilaya_code?: string
  language: Lang
  /** Honeypot: must stay empty */
  website?: string
}

export class LeadsNotAvailableError extends Error {
  constructor() {
    super('submit-lead is wired in phase 4')
    this.name = 'LeadsNotAvailableError'
  }
}

/** Phase 4: POST to the `submit-lead` Edge Function (zod, honeypot, rate limit, service role insert). */
export async function submitLead(payload: LeadPayload): Promise<void> {
  void payload
  throw new LeadsNotAvailableError()
}
