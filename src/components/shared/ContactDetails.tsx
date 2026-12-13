import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import type { ContactInfo } from '@/hooks/useContactInfo'
import { trackContactClick } from '@/lib/leads'
import { formatDzPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'

type Info = ContactInfo

const rowTitle = 'font-label text-label-md font-semibold text-navy-900'
const rowBody = 'text-body-md text-graphite-700'

/** Address, opening hours, e-mail — each row hidden while its site_settings field is empty. */
export function ContactRows({ info, showEmail = false }: { info: Info; showEmail?: boolean }) {
  const { t } = useTranslation('pages')
  return (
    <>
      {info.address && (
        <div className="flex items-start gap-md">
          <MapPin className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div>
            <p className={rowTitle}>{t('info.address')}</p>
            <p
              className={cn(rowBody, 'whitespace-pre-line')}
              lang={info.addressIsFrFallback ? 'fr' : undefined}
              dir={info.addressIsFrFallback ? 'ltr' : undefined}
            >
              {info.address}
            </p>
            {info.wilayaName && <p className={rowBody}>{info.wilayaName}</p>}
          </div>
        </div>
      )}
      {info.hours.length > 0 && (
        <div className="flex items-start gap-md">
          <Clock className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className={rowTitle}>{t('info.hours')}</p>
            <dl className="mt-xs flex flex-col gap-xs">
              {info.hours.map((row) => (
                <div key={row.days} className="flex flex-wrap justify-between gap-x-base">
                  <dt className={rowBody}>{row.days}</dt>
                  <dd className="text-body-md font-semibold text-navy-900">
                    {row.ranges.length ? <span className="num">{row.ranges.join(' · ')}</span> : t('info.closed')}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
      {showEmail && info.email && (
        <div className="flex items-start gap-md">
          <Mail className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div>
            <p className={rowTitle}>{t('info.email')}</p>
            <a href={`mailto:${info.email}`} className="text-body-md text-blue-600 underline-offset-4 hover:underline">
              <bdi>{info.email}</bdi>
            </a>
          </div>
        </div>
      )}
    </>
  )
}

/** WhatsApp + Appeler, each only when its number is configured. */
export function ContactButtons({ info, className }: { info: Info; className?: string }) {
  const { t } = useTranslation()
  if (!info.wa && !info.tel) return null
  return (
    <div className={cn('flex flex-col gap-sm sm:flex-row sm:flex-wrap', className)}>
      {info.wa && (
        <Button asChild variant="whatsapp">
          <a href={info.wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp')}>
            <WhatsAppIcon aria-hidden="true" />
            {t('actions.whatsapp')}
          </a>
        </Button>
      )}
      {info.tel && info.settings.phone && (
        <Button asChild variant="outline">
          <a href={info.tel} onClick={() => trackContactClick('phone')}>
            <Phone aria-hidden="true" />
            {t('actions.call')} · <bdi dir="ltr">{formatDzPhone(info.settings.phone)}</bdi>
          </a>
        </Button>
      )}
    </div>
  )
}

/** Static map picture; a tap opens site_settings.map_url. Hidden while map_url is empty. */
export function MapCard({ info, className }: { info: Info; className?: string }) {
  const { t } = useTranslation('pages')
  if (!info.mapUrl) return null
  return (
    <a
      href={info.mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'group relative block aspect-[16/10] overflow-hidden rounded border border-silver-300/40 bg-graphite-100 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
    >
      <img
        src={info.mapImage}
        alt={t('info.mapAlt')}
        loading="lazy"
        decoding="async"
        width={640}
        height={400}
        className="size-full object-cover transition-transform duration-reveal ease-reveal group-hover:scale-[1.03]"
      />
      <span className="absolute end-md bottom-md inline-flex h-11 items-center gap-xs rounded-sm bg-white px-md font-label text-label-md text-navy-900 shadow-soft">
        <MapPin className="size-5 text-blue-600" aria-hidden="true" />
        {t('info.openMap')}
      </span>
    </a>
  )
}
