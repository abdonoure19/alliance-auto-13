import { useTranslation } from 'react-i18next'

import { useWilayas } from '@/hooks/useContent'
import { useLang } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { groupHours, hasHours } from '@/lib/hours'
import { telHref } from '@/lib/phone'
import { mediaUrl } from '@/lib/supabase'
import { whatsappUrl } from '@/lib/whatsapp'

/** Which contact details exist in site_settings (everything empty → callers show a neutral message). */
export function useContactInfo() {
  const lang = useLang()
  const { t } = useTranslation()
  const { settings } = useSiteSettings()
  const { data: wilayas = [] } = useWilayas()
  const addressText = (lang === 'ar' && settings.address_ar?.trim()) || settings.address_fr?.trim() || null
  const addressIsFrFallback = lang === 'ar' && !settings.address_ar?.trim() && !!addressText
  const wilaya = wilayas.find((w) => w.code === settings.wilaya_code)
  const wa = whatsappUrl(settings.whatsapp, t('whatsappMessage.general', { name: settings.business_name }))
  const tel = settings.phone ? telHref(settings.phone) : null
  const hours = hasHours(settings.hours) ? groupHours(settings.hours, lang) : []
  return {
    settings,
    address: addressText,
    addressIsFrFallback,
    wilayaName: wilaya ? (lang === 'ar' ? wilaya.name_ar : wilaya.name_fr) : null,
    wa,
    tel,
    email: settings.email?.trim() || null,
    hours,
    mapUrl: settings.map_url?.trim() || null,
    mapImage: mediaUrl(settings.pages?.contact?.map_image_path, 'site-media') ?? '/map-static.svg',
    isEmpty: !addressText && !wa && !tel && !settings.email && hours.length === 0 && !settings.map_url,
  }
}

export type ContactInfo = ReturnType<typeof useContactInfo>
