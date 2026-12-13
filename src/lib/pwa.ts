export const PWA_INSTALL_DISMISSED_KEY = 'aa13_pwa_install_dismissed'

export interface MinimalWindow {
  matchMedia?: (query: string) => { matches: boolean }
}

export interface MinimalNavigator {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
  standalone?: boolean
  serviceWorker?: unknown
}

export interface MinimalStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem?: (key: string) => void
}

function getWin(win?: MinimalWindow): MinimalWindow | undefined {
  if (win) return win
  return typeof window !== 'undefined' ? window : undefined
}

function getNav(nav?: MinimalNavigator): MinimalNavigator | undefined {
  if (nav) return nav
  return typeof navigator !== 'undefined' ? (navigator as unknown as MinimalNavigator) : undefined
}

function getStorage(storage?: MinimalStorage): MinimalStorage | undefined {
  if (storage) return storage
  try {
    return typeof localStorage !== 'undefined' ? localStorage : undefined
  } catch {
    return undefined
  }
}

/** True when running installed as a standalone PWA (iOS `navigator.standalone` or CSS `display-mode: standalone`). */
export function isStandaloneMode(win?: MinimalWindow, nav?: MinimalNavigator): boolean {
  const w = getWin(win)
  const n = getNav(nav)
  if (n?.standalone === true) return true
  try {
    return Boolean(w?.matchMedia?.('(display-mode: standalone)').matches)
  } catch {
    return false
  }
}

/** True on iPhone, iPad, iPod, or iPadOS reporting as Macintosh with touch points. */
export function isIosDevice(nav?: MinimalNavigator): boolean {
  const n = getNav(nav)
  const ua = n?.userAgent ?? ''
  if (/iPhone|iPad|iPod/i.test(ua)) return true
  return /Macintosh/i.test(ua) && (n?.maxTouchPoints ?? 0) > 1
}

/** True specifically on mobile Safari on iOS (excludes Chrome/Firefox/Edge/Opera iOS wrappers). */
export function isIosSafari(nav?: MinimalNavigator): boolean {
  const n = getNav(nav)
  if (!isIosDevice(n)) return false
  const ua = n?.userAgent ?? ''
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua)
}

/** Determines whether to auto-show the iOS Safari Add-to-Home-Screen install guide on /admin. */
export function shouldShowIosInstallGuide(win?: MinimalWindow, nav?: MinimalNavigator, storage?: MinimalStorage): boolean {
  if (isStandaloneMode(win, nav)) return false
  if (!isIosSafari(nav)) return false
  const st = getStorage(storage)
  try {
    return st?.getItem(PWA_INSTALL_DISMISSED_KEY) !== '1'
  } catch {
    return true
  }
}

export function dismissIosInstallGuide(storage?: MinimalStorage): void {
  const st = getStorage(storage)
  try {
    st?.setItem(PWA_INSTALL_DISMISSED_KEY, '1')
  } catch {
    // ignore storage errors in private mode
  }
}

export type PushAvailabilityReason = 'ok' | 'ios_needs_install' | 'unsupported'

export interface PushAvailability {
  supported: boolean
  reason: PushAvailabilityReason
}

/**
 * Checks whether Web Push notifications can be activated in the current environment.
 * On iOS 16.4+, Web Push works ONLY when the PWA is opened from the Home Screen (`standalone`).
 */
export function getWebPushAvailability(
  win?: MinimalWindow & { PushManager?: unknown; Notification?: unknown },
  nav?: MinimalNavigator,
): PushAvailability {
  const w = (win ?? (typeof window !== 'undefined' ? window : undefined)) as
    | (MinimalWindow & { PushManager?: unknown; Notification?: unknown })
    | undefined
  const n = getNav(nav)

  if (isIosDevice(n) && !isStandaloneMode(w, n)) {
    return { supported: false, reason: 'ios_needs_install' }
  }

  const hasSw = Boolean(n?.serviceWorker)
  const hasPush = Boolean(w?.PushManager)
  const hasNotif = Boolean(w?.Notification)
  if (hasSw && hasPush && hasNotif) {
    return { supported: true, reason: 'ok' }
  }

  return { supported: false, reason: 'unsupported' }
}

/** Registers the admin-only Service Worker scoped to `/admin`. No-ops on public routes. */
export async function registerAdminServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  if (!window.location.pathname.startsWith('/admin')) return null
  if (!import.meta.env.PROD) return null

  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/admin' })
  } catch {
    return null
  }
}
