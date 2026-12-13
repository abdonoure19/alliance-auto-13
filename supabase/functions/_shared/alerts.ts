// Staff alert channels for new leads. In-app notifications are written by submit_lead()
// in the same transaction; the channels below are extension points:
//   - push      → Phase 9 (web push, VAPID keys in Supabase secrets)
//   - telegram  → Phase 10 (telegram-notify)
// A channel that is not configured is skipped; a failing channel never fails the lead.

export interface LeadAlert {
  leadId: string
  reference: string
  type: string
  source: string
  vehicleReference: string | null
}

export interface LeadAlertChannel {
  name: string
  enabled: () => boolean
  send: (alert: LeadAlert) => Promise<void>
}

export async function dispatchLeadAlerts(channels: LeadAlertChannel[], alert: LeadAlert): Promise<string[]> {
  const active = channels.filter((c) => {
    try {
      return c.enabled()
    } catch {
      return false
    }
  })
  const results = await Promise.allSettled(active.map((c) => c.send(alert)))
  return active.filter((_, i) => results[i].status === 'rejected').map((c) => c.name)
}
