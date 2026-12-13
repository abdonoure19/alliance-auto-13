import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { executeOfflineMutation } from '@/lib/offlineExecutor'
import {
  listOfflineMutations,
  type OfflineMutationItem,
  removeOfflineMutation,
  subscribeOfflineQueue,
  syncOfflineQueue,
} from '@/lib/offlineQueue'
import type { StaffRole } from '@/types/database'

export function useOfflineQueue(role: StaffRole | null, userId: string | null, online: boolean) {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const [items, setItems] = useState<OfflineMutationItem[]>([])
  const [syncing, setSyncing] = useState(false)
  const wasOfflineRef = useRef(!online)
  const autoAttemptedSignatureRef = useRef<string>('')

  const refresh = useCallback(async () => {
    const next = await listOfflineMutations()
    setItems(next)
  }, [])

  useEffect(() => {
    let active = true
    const load = () => {
      void listOfflineMutations().then((next) => {
        if (active) setItems(next)
      })
    }
    load()
    const unsub = subscribeOfflineQueue(load)
    return () => {
      active = false
      unsub()
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (!role || !userId || !online) return
    setSyncing(true)
    try {
      const result = await syncOfflineQueue((item) => executeOfflineMutation(role, userId, item))
      await refresh()
      if (result.synced > 0) {
        await queryClient.invalidateQueries()
        toast.success(t('pwa.offlineQueue.syncedToast', { count: result.synced }))
      }
      if (result.failed > 0) {
        toast.error(t('pwa.offlineQueue.failedToast', { count: result.failed }))
      }
    } finally {
      setSyncing(false)
    }
  }, [online, queryClient, refresh, role, t, userId])

  // Auto-replay on mount when online, and immediately when transitioning offline -> online
  useEffect(() => {
    if (!online) {
      wasOfflineRef.current = true
      autoAttemptedSignatureRef.current = ''
      return
    }
    const pendingSig = items
      .filter((i) => i.status === 'pending')
      .map((i) => i.id)
      .join(',')

    if (role && userId && pendingSig && (wasOfflineRef.current || autoAttemptedSignatureRef.current !== pendingSig)) {
      wasOfflineRef.current = false
      autoAttemptedSignatureRef.current = pendingSig
      void syncNow()
    } else if (wasOfflineRef.current && role && userId && items.length > 0) {
      wasOfflineRef.current = false
      void syncNow()
    }
  }, [items, online, role, syncNow, userId])

  const discardFailed = useCallback(async () => {
    const failed = items.filter((i) => i.status === 'failed')
    for (const item of failed) {
      await removeOfflineMutation(item.id)
    }
    await refresh()
  }, [items, refresh])

  const pendingCount = items.length
  const failedCount = items.filter((i) => i.status === 'failed').length

  return {
    items,
    pendingCount,
    failedCount,
    syncing,
    syncNow,
    discardFailed,
  }
}
