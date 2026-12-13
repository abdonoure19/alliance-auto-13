// DEV ONLY — loaded through `import.meta.env.DEV && !isSupabaseConfigured`, so it never reaches
// the production bundle. Runs the same zod schema and opening-hours rules as submit-lead,
// then answers like the Edge Function would, without sending anything.
import { checkTestDrive, type OpeningHours } from '@shared/rules.ts'
import { parseLead } from '@shared/schemas.ts'

import { fetchPublicSiteSettings } from '@/lib/data/settings'
import { LeadSubmitError, type LeadResult } from '@/lib/leads'

let counter = 0

export async function simulateSubmitLead(body: Record<string, unknown>): Promise<LeadResult> {
  await new Promise((r) => setTimeout(r, 700))
  if (typeof body.website === 'string' && body.website) return { reference: null, simulated: true }
  const parsed = parseLead(body)
  if (!parsed.success) throw new LeadSubmitError('invalid', parsed.fields)
  const lead = parsed.data
  if (lead.type === 'test_drive') {
    const hours = ((await fetchPublicSiteSettings()).hours ?? {}) as OpeningHours
    const check = checkTestDrive(hours, lead.preferred_date!, lead.preferred_slot as 'morning' | 'afternoon', new Date())
    if (check !== 'ok') throw new LeadSubmitError(check)
  }
  const reference = `D-SIM${String(++counter).padStart(3, '0')}`
  if (lead.type === 'consignment_intake' && lead.intake_vehicle) {
    const { devAddIntakeLead } = await import('./adminLeadsStore')
    await devAddIntakeLead({
      reference,
      full_name: lead.full_name,
      phone: lead.phone,
      wilaya_code: lead.wilaya_code,
      message: lead.message,
      language: lead.language,
      source: 'direct',
      intake_vehicle: lead.intake_vehicle,
    })
  }
  console.info('[submit-lead · simulation] nothing sent', { reference, type: lead.type, source: body.src ?? 'direct' })
  return { reference, simulated: true }
}
