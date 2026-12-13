import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { Badge } from '@/components/ui/badge'
import { VehicleCard } from '@/components/vehicle/VehicleCard'
import { useLocalePath } from '@/hooks/useLang'
import { byNewest, inStock, isRecent } from '@/lib/catalogue/home'
import type { CatalogueVehicle } from '@/lib/data/types'
import { cn } from '@/lib/utils'

import { SectionHeader } from './SectionHeader'

/** Latest arrivals: most recently published (4 on mobile, 6 on desktop), "Nouveau" when ≤ 7 days. */
export function LatestSection({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  const { t } = useTranslation(['pages', 'common'])
  const lp = useLocalePath()
  const [now] = useState(Date.now)
  const stock = inStock(vehicles)
  const latest = [...stock].sort(byNewest).slice(0, 6)
  if (!latest.length) return null

  return (
    <Reveal aria-labelledby="latest-title" className="bg-graphite-100 py-3xl lg:py-4xl">
      <div className="container-page">
        <SectionHeader
          id="latest-title"
          eyebrow={t('home.latest.eyebrow')}
          title={t('home.latest.title')}
          aside={
            <span className="font-label text-label-sm text-graphite-500 lg:hidden">{t('home.latest.inStock', { count: stock.length })}</span>
          }
          action={{ to: lp('/vehicules'), label: t('common:actions.seeAll') }}
        />
        <div className="grid grid-cols-1 gap-base sm:grid-cols-2 lg:grid-cols-3 lg:gap-lg">
          {latest.map((v, i) => (
            <VehicleCard
              key={v.id}
              vehicle={v}
              className={cn(i >= 4 && 'max-lg:hidden')}
              extraBadge={isRecent(v, now) ? <Badge variant="latest">{t('home.latest.newBadge')}</Badge> : undefined}
            />
          ))}
        </div>
      </div>
    </Reveal>
  )
}
