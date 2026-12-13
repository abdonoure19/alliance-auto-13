import { Menu, Phone } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { trackContactClick } from '@/lib/leads'
import { telHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/whatsapp'

const LINKS = [
  ['/vehicules', 'nav.vehicles'],
  ['/neufs', 'nav.new'],
  ['/occasions', 'nav.used'],
  ['/marques', 'nav.brands'],
  ['/vendre', 'nav.sellVehicle'],
  ['/a-propos', 'nav.about'],
  ['/contact', 'nav.contact'],
] as const

/** Full-height menu sheet: links, then large WhatsApp and Call buttons (only when configured). */
export function MobileMenu() {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const [open, setOpen] = useState(false)
  const { settings } = useSiteSettings()
  const wa = whatsappUrl(settings.whatsapp, t('whatsappMessage.general', { name: settings.business_name }))

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t('nav.openMenu')}
          className="-me-2.5 inline-flex size-11 items-center justify-center rounded-sm text-white transition-colors duration-tap hover:bg-navy-800 lg:hidden"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="end"
        closeLabel={t('nav.closeMenu')}
        className="w-full max-w-none gap-0 border-none bg-navy-950 pt-safe text-white"
      >
        <SheetTitle className="sr-only">{t('nav.menu')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.mainNav')}</SheetDescription>
        <div className="flex h-14 items-center px-5">
          <span className="font-label text-label-sm text-blue-300 uppercase">{t('nav.menu')}</span>
        </div>
        <nav aria-label={t('nav.mainNav')} className="flex flex-col px-5">
          {LINKS.map(([to, key]) => (
            <NavLink
              key={to}
              to={lp(to)}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex min-h-14 items-center border-b border-silver-300/20 font-headline text-headline-sm-mobile transition-colors duration-tap',
                  isActive ? 'text-blue-300' : 'text-white hover:text-blue-300',
                )
              }
            >
              {t(key)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-sm px-5 pt-lg pb-[calc(24px+env(safe-area-inset-bottom))]">
          {wa && (
            <Button asChild variant="whatsapp" className="h-14 md:h-14">
              <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp')}>
                <WhatsAppIcon aria-hidden="true" />
                {t('actions.whatsapp')}
              </a>
            </Button>
          )}
          {settings.phone && (
            <Button asChild variant="outline-dark" className="h-14 md:h-14">
              <a href={telHref(settings.phone)} onClick={() => trackContactClick('phone')}>
                <Phone aria-hidden="true" />
                {t('actions.call')}
              </a>
            </Button>
          )}
          <LanguageSwitch className="h-12 self-start" />
        </div>
      </SheetContent>
    </Sheet>
  )
}
