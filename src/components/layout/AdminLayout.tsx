import { BarChart3, Car, Clapperboard, Inbox, LayoutDashboard, Plus, Settings, SlidersHorizontal } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'

import logo from '@/assets/brand/logo.jpg'
import { Seo } from '@/components/shared/Seo'
import { Toaster } from '@/components/ui/sonner'
import { applyLanguage } from '@/i18n'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/admin', key: 'nav.home', icon: LayoutDashboard, end: true },
  { to: '/admin/vehicules', key: 'nav.vehicles', icon: Car },
  { to: '/admin/demandes', key: 'nav.leads', icon: Inbox },
  { to: '/admin/contenu', key: 'nav.content', icon: Clapperboard },
  { to: '/admin/reglages', key: 'nav.more', icon: SlidersHorizontal },
] as const

const SIDEBAR = [
  ...TABS.slice(0, 4),
  { to: '/admin/statistiques', key: 'nav.analytics', icon: BarChart3 },
  { to: '/admin/reglages', key: 'nav.settings', icon: Settings },
] as const

/**
 * Admin shell (Stitch admin screens): graphite-100 canvas; iPhone = navy-900 header +
 * white 5-tab bottom bar + floating "+"; desktop = navy-900 sidebar (inline-start).
 * Auth, roles and real content arrive in phase 5. Language follows the profile (fr for now).
 */
export function AdminLayout() {
  const { t } = useTranslation('admin')

  useEffect(() => {
    void applyLanguage('fr')
  }, [])

  return (
    <div className="min-h-dvh bg-graphite-100 text-navy-900 lg:flex">
      <Seo title={t('appName')} noindex />

      <aside className="hidden w-[260px] shrink-0 flex-col gap-lg bg-sidebar p-base text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex items-center gap-sm px-sm py-sm">
          <img src={logo} alt="" className="size-10 rounded-full border border-silver-300/40 object-cover" />
          <span className="font-display text-headline-sm-mobile italic">{t('appName')}</span>
        </div>
        <nav aria-label="Admin" className="flex flex-col gap-xs">
          {SIDEBAR.map(({ to, key, icon: Icon, ...rest }) => (
            <NavLink
              key={key}
              to={to}
              end={'end' in rest ? rest.end : false}
              className={({ isActive }) =>
                cn(
                  'flex h-11 items-center gap-md rounded-sm px-md font-label text-label-md transition-colors duration-tap',
                  isActive ? 'bg-sidebar-accent text-white' : 'text-silver-300 hover:bg-sidebar-accent hover:text-white',
                )
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {t(key)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-sm border-b border-silver-300/20 bg-navy-900 px-5 pt-safe text-white lg:hidden">
          <img src={logo} alt="" className="size-8 rounded-full border border-silver-300/40 object-cover" />
          <span className="font-headline text-headline-sm-mobile">{t('appName')}</span>
        </header>

        <main className="flex-1 px-5 py-base pb-[calc(96px+env(safe-area-inset-bottom))] lg:px-2xl lg:py-xl">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-silver-300 bg-white px-xs pb-safe lg:hidden"
      >
        {TABS.map(({ to, key, icon: Icon, ...rest }) => (
          <NavLink
            key={key}
            to={to}
            end={'end' in rest ? rest.end : false}
            className={({ isActive }) =>
              cn(
                'flex h-16 flex-col items-center justify-center gap-xs font-label text-label-sm',
                isActive ? 'text-blue-600' : 'text-graphite-500',
              )
            }
          >
            <Icon className="size-6" aria-hidden="true" />
            {t(key)}
          </NavLink>
        ))}
      </nav>

      <NavLink
        to="/admin/vehicules/nouveau"
        aria-label={t('nav.addVehicle')}
        className="fixed end-5 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lifted transition-transform duration-tap active:scale-[0.98] lg:hidden"
      >
        <Plus className="size-7" aria-hidden="true" />
      </NavLink>
      <Toaster />
    </div>
  )
}
