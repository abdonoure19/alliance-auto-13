import { addLeadNoteDirect, updateLeadStatusDirect } from '@/lib/adminLeads'
import { saveVehicleDraftDirect, updateVehiclePriceAndStatusDirect } from '@/lib/data/adminVehicles'
import type { OfflineMutationItem, OfflineMutationPayloads } from '@/lib/offlineQueue'
import type { StaffRole } from '@/types/database'

/** Executes a single queued mutation directly against the backend / dev store without re-queueing. */
export async function executeOfflineMutation(role: StaffRole, userId: string, item: OfflineMutationItem): Promise<void> {
  switch (item.type) {
    case 'add_lead_note': {
      const p = item.payload as OfflineMutationPayloads['add_lead_note']
      await addLeadNoteDirect(role, userId, p.leadId, p.body)
      return
    }
    case 'update_lead_status': {
      const p = item.payload as OfflineMutationPayloads['update_lead_status']
      await updateLeadStatusDirect(role, userId, p)
      return
    }
    case 'update_vehicle_price_status': {
      const p = item.payload as OfflineMutationPayloads['update_vehicle_price_status']
      await updateVehiclePriceAndStatusDirect(p.vehicleId, p.priceDzd, p.priceType, p.status)
      return
    }
    case 'save_vehicle_draft': {
      const p = item.payload as OfflineMutationPayloads['save_vehicle_draft']
      await saveVehicleDraftDirect(p.vehicleId, p.input)
      return
    }
  }
}
