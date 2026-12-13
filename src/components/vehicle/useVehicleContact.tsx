import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { track } from '@/lib/analytics'
import type { CatalogueVehicle } from '@/lib/data/types'
import { trackContactClick, type LeadFormType } from '@/lib/leads'
import { telHref } from '@/lib/phone'
import { shareLink } from '@/lib/share'
import { whatsappUrl } from '@/lib/whatsapp'

import { LeadDialog } from './LeadDialog'
import { vehicleTitle } from './vehicleText'

const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')

/**
 * Contact actions for one vehicle. Numbers come only from site_settings: an empty WhatsApp or
 * phone hides that action (never an invented number); the forms stay available.
 * Sold vehicles: every contact action is disabled.
 */
export function useVehicleContact(v: CatalogueVehicle) {
  const { t } = useTranslation(['vehicle', 'common'])
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const [lead, setLead] = useState<LeadFormType | null>(null)
  const title = vehicleTitle(v)
  const url = `${SITE_URL || window.location.origin}${lp(`/vehicules/${v.slug}`)}`
  const sold = v.status === 'sold'
  const wa = sold ? null : whatsappUrl(settings.whatsapp, t('whatsappMessage', { vehicle: title, ref: v.reference, url }))
  const tel = sold || !settings.phone ? null : telHref(settings.phone)

  const share = async () => {
    track('share_click', { vehicleId: v.id })
    const result = await shareLink({ title, text: `${title} · ${v.reference}`, url })
    if (result === 'copied') toast.success(t('contact.linkCopied'))
    else if (result === 'failed') toast.error(t('contact.shareFailed'))
  }

  const dialog = (
    <LeadDialog
      type={lead}
      onOpenChange={(open) => !open && setLead(null)}
      vehicleId={v.id}
      vehicleTitle={title}
      reference={v.reference}
    />
  )
  const onWhatsapp = () => trackContactClick('whatsapp', v.id)
  const onCall = () => trackContactClick('phone', v.id)
  return { wa, tel, sold, reserved: v.status === 'reserved', share, openLead: setLead, dialog, title, onWhatsapp, onCall }
}

