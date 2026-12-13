import { getWebPushAvailability, registerAdminServiceWorker } from '@/lib/pwa'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim()
const useDevStore = import.meta.env.DEV && !isSupabaseConfigured

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length))
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export async function getActivePushEndpoint(): Promise<string | null> {
  if (useDevStore) {
    try {
      return localStorage.getItem('aa13_dev_push_endpoint')
    } catch {
      return null
    }
  }
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  const reg = await navigator.serviceWorker.getRegistration('/admin')
  if (!reg?.pushManager) return null
  const sub = await reg.pushManager.getSubscription()
  return sub?.endpoint ?? null
}

export async function subscribeToWebPush(userId: string): Promise<{ endpoint: string }> {
  const availability = getWebPushAvailability()
  if (!availability.supported) {
    throw new Error(availability.reason)
  }

  if (useDevStore) {
    const endpoint = `https://dev.push.local/aa13/${userId}`
    try {
      localStorage.setItem('aa13_dev_push_endpoint', endpoint)
    } catch {
      // ignore
    }
    return { endpoint }
  }

  if (!supabase) throw new Error('supabase_unavailable')
  if (!VAPID_PUBLIC_KEY) throw new Error('vapid_not_configured')

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('permission_denied')
  }

  const reg = (await registerAdminServiceWorker()) ?? (await navigator.serviceWorker.ready)
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    })
  }

  const json = sub.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!sub.endpoint || !p256dh || !auth) {
    throw new Error('invalid_push_subscription')
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: sub.endpoint,
      keys: { p256dh, auth },
      user_agent: navigator.userAgent.slice(0, 200),
    },
    { onConflict: 'endpoint' },
  )
  if (error) throw error

  return { endpoint: sub.endpoint }
}

export async function unsubscribeFromWebPush(userId: string): Promise<void> {
  if (useDevStore) {
    try {
      localStorage.removeItem('aa13_dev_push_endpoint')
    } catch {
      // ignore
    }
    return
  }

  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  const reg = await navigator.serviceWorker.getRegistration('/admin')
  const sub = reg ? await reg.pushManager.getSubscription() : null
  const endpoint = sub?.endpoint ?? null

  if (sub) {
    await sub.unsubscribe()
  }
  if (supabase && endpoint) {
    await supabase.from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', endpoint)
  }
}
