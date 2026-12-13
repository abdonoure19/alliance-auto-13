import { supabase } from '@/lib/supabase'
import type { WilayaRow } from '@/types/database'

export type Wilaya = Pick<WilayaRow, 'code' | 'name_fr' | 'name_ar'>

export async function fetchWilayas(): Promise<Wilaya[]> {
  if (import.meta.env.DEV && !supabase) return (await import('./demo/source')).fetchWilayas()
  if (!supabase) return []
  const { data, error } = await supabase.from('wilayas').select('code, name_fr, name_ar').order('code')
  if (error) throw error
  return data ?? []
}

export async function countPublicVehicles(): Promise<number> {
  if (import.meta.env.DEV && !supabase) {
    const { vehicles } = await (await import('./demo/source')).fetchCatalogue()
    return vehicles.filter((v) => v.status !== 'sold').length
  }
  if (!supabase) return 0
  const { count, error } = await supabase
    .from('public_vehicles')
    .select('id', { count: 'exact', head: true })
    .neq('status', 'sold')
  if (error) throw error
  return count ?? 0
}
