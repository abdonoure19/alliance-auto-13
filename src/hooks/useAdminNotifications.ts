import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { NotificationRow } from '@/types/database'

const KEY = ['admin', 'notifications'] as const

export function useAdminNotifications() {
  const { user, isAuthenticated } = useAdminAuth()
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: [...KEY, user?.id ?? 'none'],
    enabled: isAuthenticated && isSupabaseConfigured && Boolean(supabase && user?.id),
    queryFn: async (): Promise<NotificationRow[]> => {
      const { data, error } = await supabase!
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(15)
      if (error) throw error
      return data ?? []
    },
    staleTime: 30_000,
  })

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!supabase || !user?.id) return
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .is('read_at', null)
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY })
    },
  })

  const items = query.data ?? []
  const unreadCount = items.filter((n) => !n.read_at).length

  return { items, unreadCount, markAllRead }
}
