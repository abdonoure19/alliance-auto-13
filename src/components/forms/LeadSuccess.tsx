import { CircleCheck } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { type LeadFormType, trackContactClick } from '@/lib/leads'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/whatsapp'

interface LeadSuccessProps {
  type: LeadFormType
  reference: string | null
  vehicleId?: string
  vehicleTitle?: string
  vehicleReference?: string
  onDone?: () => void
  onAgain: () => void
  className?: string
}

/** Confirmation: request reference + WhatsApp follow-up prefilled with it (when WhatsApp is configured). */
export function LeadSuccess({ type, reference, vehicleId, vehicleTitle, vehicleReference, onDone, onAgain, className }: LeadSuccessProps) {
  const { t } = useTranslation(['forms', 'common'])
  const { settings } = useSiteSettings()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const message = vehicleTitle
    ? t('success.whatsappVehicle', { reference: reference ?? '', vehicle: vehicleTitle, ref: vehicleReference ?? '' })
    : t('success.whatsappGeneral', { reference: reference ?? '', name: settings.business_name })
  const wa = whatsappUrl(settings.whatsapp, message)

  return (
    <div role="status" className={cn('flex flex-col items-start gap-base', className)}>
      <CircleCheck className="size-10 text-success" aria-hidden="true" />
      <h3 ref={heading} tabIndex={-1} className="font-headline text-headline-sm-mobile text-navy-900 outline-none lg:text-headline-sm">
        {t('success.title')}
      </h3>
      {reference && (
        <p className="rounded-sm bg-graphite-100 px-md py-sm font-label text-label-md text-navy-900">
          {t('success.reference')} <bdi className="num font-semibold">{reference}</bdi>
        </p>
      )}
      <p className="text-body-md text-graphite-700">{t(`success.body.${type}`)}</p>
      <div className="flex w-full flex-col gap-sm sm:flex-row">
        {wa && (
          <Button asChild variant="whatsapp" className="sm:flex-1">
            <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp', vehicleId)}>
              <WhatsAppIcon />
              {t('success.continueWhatsapp')}
            </a>
          </Button>
        )}
        {onDone ? (
          <Button type="button" variant="outline" className="sm:flex-1" onClick={onDone}>
            {t('common:actions.close')}
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onAgain}>
            {t('success.again')}
          </Button>
        )}
      </div>
    </div>
  )
}
