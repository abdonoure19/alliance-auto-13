import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { Logo } from '@/components/shared/Logo'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { trackContactClick } from '@/lib/leads'
import { formatDzPhone, telHref } from '@/lib/phone'
import { whatsappUrl } from '@/lib/whatsapp'
import type { Socials } from '@/types/database'

const SOCIAL_LABELS: Record<keyof Socials, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
}

const YEAR = new Date().getFullYear()

const linkClass = 'text-body-md text-silver-300 transition-colors duration-tap hover:text-white'
const titleClass = 'font-label text-label-sm text-blue-300 uppercase'

/** Footer: every contact and social entry comes from site_settings and is hidden while empty. */
export function PublicFooter() {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const lang = useLang()
  const { settings } = useSiteSettings()
  const address = (lang === 'ar' && settings.address_ar) || settings.address_fr
  const socials = Object.entries(settings.socials ?? {}).filter(([, url]) => typeof url === 'string' && url.trim()) as [
    keyof Socials,
    string,
  ][]
  const hasContact = settings.phone || settings.whatsapp || settings.email || address

  return (
    <footer className="border-t border-silver-300/20 bg-navy-900 text-white">
      <div className="container-page grid grid-cols-1 gap-xl py-2xl md:grid-cols-2 lg:grid-cols-12">
        <div className="flex flex-col gap-md lg:col-span-4">
          <Logo to={lp('/')} size="sm" />
          <p className="text-body-md text-silver-300">{t('tagline')}</p>
        </div>

        <div className="flex flex-col gap-sm lg:col-span-2">
          <p className={titleClass}>{t('footer.navigation')}</p>
          <Link to={lp('/vehicules')} className={linkClass}>{t('nav.vehicles')}</Link>
          <Link to={lp('/neufs')} className={linkClass}>{t('nav.new')}</Link>
          <Link to={lp('/occasions')} className={linkClass}>{t('nav.used')}</Link>
          <Link to={lp('/marques')} className={linkClass}>{t('nav.brands')}</Link>
          <Link to={lp('/vendre')} className={linkClass}>{t('nav.sellVehicle')}</Link>
        </div>

        <div className="flex flex-col gap-sm lg:col-span-2">
          <p className={titleClass}>{t('footer.information')}</p>
          <Link to={lp('/a-propos')} className={linkClass}>{t('nav.about')}</Link>
          <Link to={lp('/faq')} className={linkClass}>{t('nav.faq')}</Link>
          <Link to={lp('/mentions-legales')} className={linkClass}>{t('nav.legal')}</Link>
          <Link to={lp('/confidentialite')} className={linkClass}>{t('nav.privacy')}</Link>
        </div>

        <div className="flex flex-col gap-sm lg:col-span-3">
          {hasContact && (
            <>
              <p className={titleClass}>{t('footer.contact')}</p>
              {settings.phone && (
                <a href={telHref(settings.phone)} onClick={() => trackContactClick('phone')} className={linkClass}>
                  <bdi dir="ltr">{formatDzPhone(settings.phone)}</bdi>
                </a>
              )}
              {settings.whatsapp && (
                <a
                  href={whatsappUrl(settings.whatsapp) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackContactClick('whatsapp')}
                  className={linkClass}
                >
                  {t('actions.whatsapp')} · <bdi dir="ltr">{formatDzPhone(settings.whatsapp)}</bdi>
                </a>
              )}
              {settings.email && (
                <a href={`mailto:${settings.email}`} className={linkClass}>
                  <bdi>{settings.email}</bdi>
                </a>
              )}
              {address && <p className="text-body-md whitespace-pre-line text-silver-300">{address}</p>}
            </>
          )}
          {socials.length > 0 && (
            <>
              <p className={`${titleClass} ${hasContact ? 'mt-base' : ''}`}>{t('footer.follow')}</p>
              <div className="flex flex-wrap gap-sm">
                {socials.map(([key, url]) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center rounded-sm border border-silver-300/30 px-md font-label text-label-md text-white transition-colors duration-tap hover:bg-navy-800"
                  >
                    {SOCIAL_LABELS[key]}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex lg:col-span-1 lg:justify-end">
          <LanguageSwitch className="h-10" />
        </div>
      </div>

      <div className="border-t border-silver-300/20">
        <div className="container-page flex flex-col gap-xs py-base font-label text-label-sm text-silver-300 md:flex-row md:items-center md:justify-between">
          <span>{t('footer.rights', { year: YEAR, name: settings.business_name })}</span>
          <span>{t('footer.priceNote')}</span>
        </div>
      </div>
    </footer>
  )
}
