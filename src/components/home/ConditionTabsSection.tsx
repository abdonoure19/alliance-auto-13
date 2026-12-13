import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { VehicleCard } from '@/components/vehicle/VehicleCard'
import { useLocalePath } from '@/hooks/useLang'
import { byNewest, inStock } from '@/lib/catalogue/home'
import type { CatalogueVehicle } from '@/lib/data/types'
import type { VehicleCondition } from '@/types/database'

import { SectionHeader } from './SectionHeader'

/** One section, two tabs (Neufs / Occasions) + "Voir tout" towards /neufs or /occasions. */
export function ConditionTabsSection({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const stock = inStock(vehicles).sort(byNewest)
  const groups: Record<VehicleCondition, CatalogueVehicle[]> = {
    new: stock.filter((v) => v.condition === 'new'),
    used: stock.filter((v) => v.condition === 'used'),
  }
  if (!stock.length) return null

  const tab = (c: VehicleCondition) => {
    const list = groups[c]
    const to = lp(c === 'new' ? '/neufs' : '/occasions')
    return (
      <TabsContent value={c} className="flex flex-col gap-lg">
        {list.length ? (
          <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-base overflow-x-auto px-5 pb-xs [scrollbar-width:none] md:-mx-8 md:scroll-px-8 md:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-lg lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
            {list.slice(0, 6).map((v, i) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                className={`w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-auto ${i >= 3 ? 'lg:hidden' : ''}`}
              />
            ))}
          </div>
        ) : (
          <p className="text-body-md text-graphite-500">{t('home.byCondition.empty')}</p>
        )}
        <Link
          to={to}
          className="inline-flex min-h-11 items-center gap-xs self-start font-label text-label-md text-blue-600 hover:text-blue-500"
        >
          {c === 'new' ? t('home.byCondition.seeAllNew') : t('home.byCondition.seeAllUsed')}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </TabsContent>
    )
  }

  return (
    <Reveal aria-labelledby="condition-title" className="py-3xl lg:py-4xl">
      <div className="container-page">
        <Tabs defaultValue={groups.new.length || !groups.used.length ? 'new' : 'used'} className="gap-lg">
          <SectionHeader
            id="condition-title"
            eyebrow={t('home.byCondition.eyebrow')}
            title={t('home.byCondition.title')}
            className="mb-0 lg:mb-0"
            aside={
              <TabsList className="w-full sm:w-auto">
                {(['new', 'used'] as const).map((c) => (
                  <TabsTrigger key={c} value={c} className="h-10 flex-1 px-lg sm:flex-none">
                    {t(`home.byCondition.${c}`)} (<span className="num">{groups[c].length}</span>)
                  </TabsTrigger>
                ))}
              </TabsList>
            }
          />
          {tab('new')}
          {tab('used')}
        </Tabs>
      </div>
    </Reveal>
  )
}
