import {
  BarChart3,
  Bell,
  Car,
  Clapperboard,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'

import logo from '@/assets/brand/logo.jpg'
import { InstallPwaGuide } from '@/components/admin/InstallPwaGuide'
import { Seo } from '@/components/shared/Seo'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Toaster } from '@/components/ui/sonner'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { useAdminNotifications } from '@/hooks/useAdminNotifications'
import { useOfflineQueue } from '@/hooks/useOfflineQueue'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { canAccessAdminPath } from '@/lib/admin/permissions'
import { dismissIosInstallGuide, isStandaloneMode, registerAdminServiceWorker, shouldShowIosInstallGuide } from '@/lib/pwa'
import { cn } from '@/lib/utils'
import type { StaffRole } from '@/types/database'

const DEV_ROLES: StaffRole[] = ['owner', 'admin', 'sales', 'content']

function initialsOf(name: string | null | undefined, email: string | null | undefined): string {
  const src = (name ?? '').trim() || (email ?? 'AA').split('@')[0]
  const parts = src.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return src.slice(0, 2).toUpperCase()
}

function titleKeyForPath(pathname: string): string {
  if (pathname.startsWith('/admin/vehicules/nouveau')) return 'nav.addVehicle'
  if (/^\/admin\/vehicules\/[^/]+\/apercu/.test(pathname)) return 'vehicles.preview.title'
  if (/^\/admin\/vehicules\/[^/]+$/.test(pathname)) return 'vehicles.actions.edit'
  if (pathname.startsWith('/admin/vehicules')) return 'nav.vehicles'
  if (/^\/admin\/demandes\/[^/]+$/.test(pathname)) return 'crm.detail.title'
  if (pathname.startsWith('/admin/demandes')) return 'nav.leads'
  if (pathname.startsWith('/admin/contenu')) return 'nav.content'
  if (pathname.startsWith('/admin/statistiques')) return 'nav.analytics'
  if (pathname.startsWith('/admin/reglages')) return 'nav.settings'
  return 'nav.dashboard'
}

export function AdminLayout() {
  const { t } = useTranslation('admin')
  const location = useLocation()
  const online = useOnlineStatus()
  const {
    loading,
    isAuthenticated,
    isDevSimulated,
    user,
    profile,
    role,
    language,
    can,
    signOut,
    setLanguage,
    setDevRole,
  } = useAdminAuth()
  const { items: notifications, unreadCount, markAllRead } = useAdminNotifications()

  const [moreOpen, setMoreOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [installGuideOpen, setInstallGuideOpen] = useState(() => shouldShowIosInstallGuide())
  const { pendingCount, failedCount, syncing, syncNow, discardFailed } = useOfflineQueue(role, user?.id ?? null, online)

  // Register admin-only PWA service worker (/admin scope)
  useEffect(() => {
    void registerAdminServiceWorker()
  }, [])

  // Hide iOS install sheet automatically if app transitions to standalone mode
  useEffect(() => {
    if (isStandaloneMode()) {
      setInstallGuideOpen(false)
      return
    }
    const mql = window.matchMedia('(display-mode: standalone)')
    const onChange = () => {
      if (mql.matches) setInstallGuideOpen(false)
    }
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  // Admin dark mode follows system preference (prefers-color-scheme: dark)
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => document.documentElement.classList.toggle('dark', mql.matches)
    sync()
    mql.addEventListener('change', sync)
    return () => {
      mql.removeEventListener('change', sync)
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const sidebarItems = useMemo(
    () =>
      [
        { to: '/admin', key: 'nav.dashboard', icon: LayoutDashboard, end: true, visible: can('overview:view') },
        { to: '/admin/vehicules', key: 'nav.vehicles', icon: Car, visible: can('vehicles:read') },
        { to: '/admin/demandes', key: 'nav.leads', icon: Inbox, visible: can('leads:read') },
        { to: '/admin/contenu', key: 'nav.content', icon: Clapperboard, visible: can('content:manage') },
        {
          to: '/admin/statistiques',
          key: 'nav.analytics',
          icon: BarChart3,
          visible: can('analytics:full') || can('analytics:own') || can('analytics:content'),
        },
        { to: '/admin/reglages', key: 'nav.settings', icon: Settings, visible: can('settings:manage') },
      ].filter((item) => item.visible),
    [can],
  )

  const mobileTabs = useMemo(
    () =>
      [
        { to: '/admin', key: 'nav.home', icon: LayoutDashboard, end: true, visible: can('overview:view') },
        { to: '/admin/vehicules', key: 'nav.vehicles', icon: Car, visible: can('vehicles:read') },
        { to: '/admin/demandes', key: 'nav.leads', icon: Inbox, visible: can('leads:read') },
        { to: '/admin/contenu', key: 'nav.content', icon: Clapperboard, visible: can('content:manage') },
      ].filter((item) => item.visible),
    [can],
  )

  if (loading) {
    return (
      <div className="min-h-dvh bg-graphite-100 p-xl dark:bg-navy-950" aria-busy="true">
        <Seo title={t('appName')} noindex />
        <div className="mx-auto flex max-w-(--container-page) flex-col gap-base">
          <Skeleton className="h-14 w-full" />
          <div className="grid grid-cols-2 gap-sm lg:grid-cols-5">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="hidden h-28 w-full lg:block" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname + location.search }} replace />
  }

  if (!profile?.is_active || !role) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-graphite-100 p-base dark:bg-navy-950">
        <Seo title={t('appName')} noindex />
        <div className="w-full max-w-[440px]">
          <ErrorState title={t('auth.inactiveTitle')} description={t('auth.inactiveBody')} />
          <div className="mt-base flex justify-center">
            <Button variant="outline" onClick={() => void signOut()}>
              <LogOut className="size-4" aria-hidden="true" />
              {t('actions.signOut')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const allowedOnRoute = canAccessAdminPath(role, location.pathname)
  const pageTitle = t(titleKeyForPath(location.pathname))
  const displayName = profile.full_name || user?.email || t(`roles.${role}`)
  const tabGridCols =
    mobileTabs.length === 4 ? 'grid-cols-5' : mobileTabs.length === 3 ? 'grid-cols-4' : mobileTabs.length === 2 ? 'grid-cols-3' : 'grid-cols-2'

  return (
    <div className="min-h-dvh bg-graphite-100 text-navy-900 dark:bg-navy-950 dark:text-white lg:flex">
      <Seo title={pageTitle} noindex />

      {/* Desktop Sidebar (inline-start: left in FR, right in AR) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-e border-silver-300/20 bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex flex-col gap-xl p-lg">
          <div className="flex items-center gap-md">
            <img src={logo} alt={t('appName')} className="size-10 rounded-full border border-silver-300/40 object-cover" />
            <div className="min-w-0">
              <p className="font-display text-headline-sm-mobile italic leading-none text-white">{t('appName')}</p>
              <p className="mt-xs font-label text-label-sm text-blue-300">{t('shell.privateShowroom')}</p>
            </div>
          </div>

          <nav aria-label="Admin" className="flex flex-col gap-xs">
            {sidebarItems.map(({ to, key, icon: Icon, end }) => (
              <NavLink
                key={key}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-11 items-center gap-md rounded-sm px-md font-label text-label-md transition-colors duration-tap',
                    isActive ? 'bg-blue-600 text-white' : 'text-silver-300 hover:bg-navy-800 hover:text-white',
                  )
                }
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t(key)}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-md border-t border-silver-300/20 p-lg">
          {isDevSimulated && setDevRole && (
            <div className="flex flex-col gap-xs rounded-sm bg-navy-800 p-sm">
              <span className="font-label text-label-sm text-blue-300">{t('dev.roleSwitch')}</span>
              <div className="grid grid-cols-2 gap-xs">
                {DEV_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDevRole(r)}
                    className={cn(
                      'h-8 truncate rounded-sm px-sm font-label text-label-sm transition-colors duration-tap',
                      role === r ? 'bg-blue-600 text-white' : 'bg-navy-900 text-silver-300 hover:text-white',
                    )}
                  >
                    {t(`roles.${r}`)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-sm">
            <button
              type="button"
              onClick={() => void setLanguage(language === 'fr' ? 'ar' : 'fr')}
              className="inline-flex h-11 flex-1 items-center justify-center gap-xs rounded-sm border border-silver-300/30 px-sm font-label text-label-sm text-white transition-colors duration-tap hover:bg-navy-800"
            >
              <Globe className="size-4" aria-hidden="true" />
              <span>{language === 'fr' ? 'العربية' : 'Français'}</span>
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t('notifications.title')}
              className="relative inline-flex size-11 items-center justify-center rounded-sm border border-silver-300/30 text-white transition-colors duration-tap hover:bg-navy-800"
            >
              <Bell className="size-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute end-1.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 font-label text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-sm">
            <div className="flex min-w-0 items-center gap-md">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-silver-300/30 bg-navy-800 font-label text-label-md text-white">
                {initialsOf(profile.full_name, user?.email)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-label text-label-md text-white">{displayName}</p>
                <p className="truncate font-label text-label-sm text-silver-300">{t(`roles.${role}`)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label={t('actions.signOut')}
              title={t('actions.signOut')}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-silver-300 transition-colors duration-tap hover:bg-navy-800 hover:text-white"
            >
              <LogOut className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* iPhone Header */}
        <header className="sticky top-0 z-40 flex min-h-14 items-center justify-between border-b border-silver-300/20 bg-navy-900 px-5 pt-safe text-white lg:hidden">
          <div className="flex min-w-0 items-center gap-sm">
            <img src={logo} alt={t('appName')} className="size-8 shrink-0 rounded-full border border-silver-300/40 object-cover" />
            <div className="min-w-0">
              <h1 className="truncate font-headline text-headline-sm-mobile leading-none text-white">{pageTitle}</h1>
              <p className="mt-xs truncate font-label text-label-sm text-blue-300">
                {displayName} · {t(`roles.${role}`)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-xs">
            <button
              type="button"
              onClick={() => void setLanguage(language === 'fr' ? 'ar' : 'fr')}
              aria-label={t('shell.switchLanguage')}
              className="inline-flex h-11 min-w-11 items-center justify-center rounded-sm px-sm font-label text-label-md text-white transition-colors duration-tap hover:bg-navy-800"
            >
              {language === 'fr' ? 'ع' : 'FR'}
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t('notifications.title')}
              className="relative inline-flex size-11 items-center justify-center rounded-sm text-white transition-colors duration-tap hover:bg-navy-800"
            >
              <Bell className="size-5" aria-hidden="true" />
              {unreadCount > 0 && <span className="absolute end-2 top-2 size-2.5 rounded-full bg-blue-500" />}
            </button>
          </div>
        </header>

        {/* Desktop Top Bar */}
        <header className="hidden h-[72px] items-center justify-between border-b border-silver-300/50 bg-white px-xl dark:border-navy-800 dark:bg-navy-900 lg:flex">
          <h1 className="font-headline text-headline-md text-navy-900 dark:text-white">{pageTitle}</h1>
          <div className="flex items-center gap-md">
            {can('vehicles:create') && (
              <Button asChild size="default" className="h-11 px-lg">
                <Link to="/admin/vehicules/nouveau">
                  <Plus className="size-5" aria-hidden="true" />
                  <span>{t('nav.addVehicle')}</span>
                </Link>
              </Button>
            )}
          </div>
        </header>

        {/* Offline Banner */}
        {!online && (
          <div
            role="status"
            className="flex items-center justify-center gap-sm border-b border-warning/40 bg-warning/15 px-base py-sm font-label text-label-md text-navy-900 dark:text-white"
          >
            <WifiOff className="size-4 shrink-0 text-warning" aria-hidden="true" />
            <span>{t('states.offline')}</span>
          </div>
        )}

        {/* Pending Offline Mutations Banner */}
        {pendingCount > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-sm border-b border-blue-600/30 bg-blue-600/10 px-base py-sm font-label text-label-md text-navy-900 dark:text-white"
          >
            <div className="flex flex-wrap items-center gap-xs">
              <RefreshCw className={cn('size-4 shrink-0 text-blue-600 dark:text-blue-300', syncing && 'animate-spin')} aria-hidden="true" />
              <span>
                <bdi className="num font-semibold">{pendingCount}</bdi>{' '}
                {t('pwa.offlineQueue.pendingLabel', { count: pendingCount })}
              </span>
              {failedCount > 0 && (
                <span className="rounded-sm bg-danger/15 px-xs py-0.5 text-label-sm text-danger">
                  {t('pwa.offlineQueue.failedCount', { count: failedCount })}
                </span>
              )}
            </div>
            <div className="flex items-center gap-xs">
              {failedCount > 0 && (
                <Button type="button" variant="ghost" size="sm" className="h-11" onClick={() => void discardFailed()}>
                  {t('pwa.offlineQueue.discardFailed')}
                </Button>
              )}
              <Button
                type="button"
                variant="default"
                size="sm"
                className="h-11"
                disabled={!online || syncing}
                onClick={() => void syncNow()}
              >
                <RefreshCw className={cn('size-4', syncing && 'animate-spin')} aria-hidden="true" />
                <span>{syncing ? t('pwa.offlineQueue.syncing') : t('pwa.offlineQueue.syncNow')}</span>
              </Button>
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 overflow-x-hidden px-5 py-base pb-[calc(96px+env(safe-area-inset-bottom))] lg:px-xl lg:py-xl lg:pb-xl">
          {allowedOnRoute ? (
            <Outlet />
          ) : (
            <EmptyState
              icon={ShieldAlert}
              title={t('auth.forbiddenTitle')}
              description={t('auth.forbiddenBody')}
              action={
                <Button asChild variant="default">
                  <Link to="/admin">{t('actions.backHome')}</Link>
                </Button>
              }
            />
          )}
        </main>
      </div>

      {/* iPhone Bottom Tab Bar */}
      <nav
        aria-label="Admin"
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 grid border-t border-silver-300 bg-white px-xs pb-safe dark:border-navy-800 dark:bg-navy-900 lg:hidden',
          tabGridCols,
        )}
      >
        {mobileTabs.map(({ to, key, icon: Icon, end }) => (
          <NavLink
            key={key}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex h-16 flex-col items-center justify-center gap-xs font-label text-label-sm',
                isActive ? 'text-blue-600 dark:text-blue-500' : 'text-graphite-500 dark:text-silver-300',
              )
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            <span className="truncate">{t(key)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={cn(
            'flex h-16 flex-col items-center justify-center gap-xs font-label text-label-sm',
            moreOpen ? 'text-blue-600 dark:text-blue-500' : 'text-graphite-500 dark:text-silver-300',
          )}
        >
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          <span className="truncate">{t('nav.more')}</span>
        </button>
      </nav>

      {/* Floating "+" Add Vehicle Button (iPhone, only when role can create) */}
      {can('vehicles:create') && (
        <NavLink
          to="/admin/vehicules/nouveau"
          aria-label={t('nav.addVehicle')}
          className="fixed end-5 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lifted transition-transform duration-tap active:scale-[0.98] lg:hidden"
        >
          <Plus className="size-7" aria-hidden="true" />
        </NavLink>
      )}

      {/* Mobile "Plus" Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" closeLabel={t('actions.close')} className="pb-[calc(24px+env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>{t('nav.more')}</SheetTitle>
          </SheetHeader>
          <div className="mt-base flex flex-col gap-sm">
            {(can('analytics:full') || can('analytics:own') || can('analytics:content')) && (
              <Button asChild variant="outline" className="h-12 justify-start" onClick={() => setMoreOpen(false)}>
                <Link to="/admin/statistiques">
                  <BarChart3 className="size-5" aria-hidden="true" />
                  <span>{t('nav.analytics')}</span>
                </Link>
              </Button>
            )}
            {can('settings:manage') && (
              <Button asChild variant="outline" className="h-12 justify-start" onClick={() => setMoreOpen(false)}>
                <Link to="/admin/reglages">
                  <Settings className="size-5" aria-hidden="true" />
                  <span>{t('nav.settings')}</span>
                </Link>
              </Button>
            )}
            <Button type="button" variant="outline" className="h-12 justify-start" onClick={() => void setLanguage(language === 'fr' ? 'ar' : 'fr')}>
              <Globe className="size-5" aria-hidden="true" />
              <span>{language === 'fr' ? 'العربية' : 'Français'}</span>
            </Button>

            {isDevSimulated && setDevRole && (
              <div className="rounded-sm border border-silver-300/50 p-sm dark:border-navy-800">
                <p className="mb-xs font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('dev.roleSwitch')}</p>
                <div className="grid grid-cols-2 gap-xs">
                  {DEV_ROLES.map((r) => (
                    <Button
                      key={r}
                      type="button"
                      size="sm"
                      variant={role === r ? 'default' : 'outline'}
                      className="h-11"
                      onClick={() => setDevRole(r)}
                    >
                      {t(`roles.${r}`)}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <Button type="button" variant="destructive" className="h-12 justify-start" onClick={() => void signOut()}>
              <LogOut className="size-5" aria-hidden="true" />
              <span>{t('actions.signOut')}</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Notifications Sheet */}
      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent side="end" closeLabel={t('actions.close')}>
          <SheetHeader>
            <SheetTitle>{t('notifications.title')}</SheetTitle>
          </SheetHeader>
          <div className="mt-base flex flex-col gap-sm">
            {unreadCount > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={() => markAllRead.mutate()}>
                {t('notifications.markAllRead')}
              </Button>
            )}
            {notifications.length === 0 ? (
              <EmptyState icon={Bell} title={t('notifications.emptyTitle')} description={t('notifications.emptyBody')} />
            ) : (
              <div className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
                {notifications.map((n) => (
                  <div key={n.id} className="flex flex-col gap-xs py-sm">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-md font-semibold text-navy-900 dark:text-white">{n.kind}</span>
                      {!n.read_at && <span className="size-2 rounded-full bg-blue-600" />}
                    </div>
                    <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                      <bdi>{new Date(n.created_at).toLocaleString(language === 'ar' ? 'ar-DZ' : 'fr-FR')}</bdi>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <InstallPwaGuide
        open={installGuideOpen}
        onDismiss={() => {
          dismissIosInstallGuide()
          setInstallGuideOpen(false)
        }}
      />

      <Toaster />
    </div>
  )
}
