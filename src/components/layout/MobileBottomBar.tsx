import { Heart, Home, Search } from 'lucide-react'
import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { useFavorites } from '@/hooks/useFavorites'
import { useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { trackContactClick } from '@/lib/leads'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/whatsapp'

const item = 'relative flex h-16 flex-col items-center justify-center gap-xs font-label text-label-sm transition-colors duration-tap'

/** 64px + safe area. Accueil · Recherche · Favoris (count) · WhatsApp (only when configured). */
export function MobileBottomBar() {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const { count } = useFavorites()
  const { settings } = useSiteSettings()
  const wa = whatsappUrl(settings.whatsapp, t('whatsappMessage.general', { name: settings.business_name }))
  const tone = ({ isActive }: { isActive: boolean }) => cn(item, isActive ? 'text-blue-300' : 'text-silver-300')

  return (
    <nav
      aria-label={t('nav.mobileNav')}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 grid border-t border-silver-300/20 bg-navy-950 px-sm pb-safe text-white lg:hidden',
        wa ? 'grid-cols-4' : 'grid-cols-3',
      )}
    >
      <NavLink to={lp('/')} end className={tone}>
        <Home className="size-6" aria-hidden="true" />
        {t('nav.home')}
      </NavLink>
      <NavLink to={lp('/vehicules')} className={tone}>
        <Search className="size-6" aria-hidden="true" />
        {t('nav.search')}
      </NavLink>
      <NavLink to={lp('/favoris')} className={tone}>
        <span className="relative">
          <Heart className="size-6" aria-hidden="true" />
          {count > 0 && (
            <span className="num absolute -end-2.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] leading-5 font-semibold text-white">
              {count}
            </span>
          )}
        </span>
        {t('nav.favorites')}
      </NavLink>
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContactClick('whatsapp')}
          className={cn(item, 'text-whatsapp')}
        >
          <WhatsAppIcon className="size-6" aria-hidden="true" />
          {t('actions.whatsapp')}
        </a>
      )}
    </nav>
  )
}
