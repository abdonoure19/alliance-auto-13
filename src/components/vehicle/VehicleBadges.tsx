import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import type { CatalogueVehicle } from '@/lib/data/types'
import { cn } from '@/lib/utils'

/** Status / condition badge (sold > reserved > new|used) + optional extra + DÉMO, top inline-start. */
export function VehicleBadges({ v, extra, className }: { v: CatalogueVehicle; extra?: React.ReactNode; className?: string }) {
  const { t } = useTranslation()
  const { settings } = useSiteSettings()
  const status =
    v.status === 'sold' ? (
      <Badge variant="sold">{t('badge.sold')}</Badge>
    ) : v.status === 'reserved' ? (
      <Badge variant="reserved">{t('badge.reserved')}</Badge>
    ) : v.condition ? (
      <Badge variant={v.condition === 'new' ? 'new' : 'used'}>{t(`badge.${v.condition}`)}</Badge>
    ) : null
  return (
    <div className={cn('absolute start-md top-md flex flex-wrap gap-xs', className)}>
      {status}
      {extra}
      {v.is_demo && settings.demo_mode && <Badge variant="demo">{t('badge.demo')}</Badge>}
    </div>
  )
}
