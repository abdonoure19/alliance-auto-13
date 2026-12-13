import { ChevronDown, Search } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { Logo } from '@/components/shared/Logo'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLocalePath } from '@/hooks/useLang'
import { useScrollHeader } from '@/hooks/useScrollHeader'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { stripLangPrefix } from '@/i18n/locale'
import { trackContactClick } from '@/lib/leads'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/whatsapp'

import { MobileMenu } from './MobileMenu'

const BODY_LINKS = ['suv', 'citadine', 'berline', 'compacte'] as const
const BUDGET_LINKS = [
  { key: 'under300', query: 'max=3000000' },
  { key: 'from300to600', query: 'min=3000000&max=6000000' },
  { key: 'over600', query: 'min=6000000' },
] as const

/**
 * Mobile 56px: navy-950, sticky, slides away on scroll down, back on scroll up.
 * Desktop 72px: transparent over the homepage hero, navy-950 after 80px of scroll.
 */
export function PublicHeader() {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const { pathname } = useLocation()
  const { settings } = useSiteSettings()
  const { scrolled, hidden } = useScrollHeader(80, 56)
  const isHome = stripLangPrefix(pathname) === '/'
  const transparent = isHome && !scrolled
  const wa = whatsappUrl(settings.whatsapp, t('whatsappMessage.general', { name: settings.business_name }))

  const navLink = ({ isActive }: { isActive: boolean }) =>
    cn(
      'font-label text-label-md transition-colors duration-tap hover:text-white',
      isActive ? 'text-white' : 'text-silver-300',
    )

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b text-white transition-[transform,background-color,border-color] duration-sheet ease-sheet',
        'h-14 border-silver-300/20 bg-navy-950 lg:h-[72px]',
        hidden && 'max-lg:-translate-y-full',
        transparent && 'lg:border-transparent lg:bg-transparent',
      )}
    >
      <div className="container-page flex h-full items-center justify-between gap-sm lg:gap-lg">
        <Logo to={lp('/')} />

        {/* Desktop navigation */}
        <nav aria-label={t('nav.mainNav')} className="hidden items-center gap-xl lg:flex">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="inline-flex h-11 items-center gap-xs font-label text-label-md text-white outline-none hover:text-blue-300 focus-visible:ring-[3px] focus-visible:ring-ring/50">
              {t('nav.vehicles')}
              <ChevronDown className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-[36rem] p-base">
              <div className="grid grid-cols-3 gap-base">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t('nav.vehicles')}</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to={lp('/vehicules')}>{t('nav.allVehicles')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={lp('/neufs')}>{t('nav.new')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={lp('/occasions')}>{t('nav.used')}</Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t('nav.byBody')}</DropdownMenuLabel>
                  {BODY_LINKS.map((b) => (
                    <DropdownMenuItem key={b} asChild>
                      <Link to={lp(`/vehicules?carrosserie=${b}`)}>{t(`enums.body.${b}`)}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t('nav.byBudget')}</DropdownMenuLabel>
                  {BUDGET_LINKS.map((b) => (
                    <DropdownMenuItem key={b.key} asChild>
                      <Link to={lp(`/vehicules?${b.query}`)}>{t(`budget.${b.key}`)}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <NavLink to={lp('/marques')} className={navLink}>
            {t('nav.brands')}
          </NavLink>
          <NavLink to={lp('/vendre')} className={navLink}>
            {t('nav.sellVehicle')}
          </NavLink>
          <NavLink to={lp('/a-propos')} className={navLink}>
            {t('nav.about')}
          </NavLink>
          <NavLink to={lp('/contact')} className={navLink}>
            {t('nav.contact')}
          </NavLink>
        </nav>

        <div className="flex items-center lg:gap-md">
          <Link
            to={lp('/vehicules')}
            aria-label={t('actions.search')}
            className="inline-flex size-11 max-[359px]:hidden items-center justify-center rounded-sm text-white transition-colors duration-tap hover:bg-navy-800 lg:hidden"
          >
            <Search className="size-6" aria-hidden="true" />
          </Link>
          <LanguageSwitch className="h-9 px-sm text-label-sm lg:h-11 lg:px-md lg:text-label-md" />
          {wa && (
            <Button asChild variant="whatsapp" className="hidden lg:inline-flex">
              <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp')}>
                <WhatsAppIcon aria-hidden="true" />
                {t('actions.whatsapp')}
              </a>
            </Button>
          )}
          <MobileMenu />
        </div>
      </div>
    </header>
  )
}
