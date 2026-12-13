import { useTranslation } from 'react-i18next'

import { useSiteSettings } from '@/hooks/useSiteSettings'
import { cn } from '@/lib/utils'

/** Visible while site_settings.demo_mode is on: demo vehicles must never pass for real stock. */
export function DemoBanner({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { settings } = useSiteSettings()
  if (!settings.demo_mode) return null
  return (
    <div
      role="note"
      className={cn('border-b border-graphite-100 bg-graphite-100 px-5 py-xs text-center font-label text-label-sm text-graphite-700', className)}
    >
      {t('states.demoBanner')}
    </div>
  )
}
