import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { useLocalePath } from '@/hooks/useLang'
import { DEFAULT_FILTERS, type Filters, filterVehicles, serializeFilters } from '@/lib/catalogue/filters'
import type { CatalogueVehicle } from '@/lib/data/types'

const SHORTCUTS: { key: string; patch: Partial<Filters> }[] = [
  { key: 'under300', patch: { priceMax: 3_000_000 } },
  { key: 'from300to600', patch: { priceMin: 3_000_000, priceMax: 6_000_000 } },
  { key: 'suv', patch: { bodies: ['suv'] } },
  { key: 'citadine', patch: { bodies: ['citadine'] } },
  { key: 'automatic', patch: { transmissions: ['automatique'] } },
]

/** Budget / body / gearbox chips → catalogue URLs with the phase 2 parameters. Empty shortcuts are hidden. */
export function ShortcutsSection({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const chips = SHORTCUTS.map(({ key, patch }) => {
    const f = { ...DEFAULT_FILTERS, ...patch }
    return { key, count: filterVehicles(vehicles, f).length, to: `${lp('/vehicules')}?${serializeFilters(f)}` }
  }).filter((c) => c.count > 0)
  if (!chips.length) return null

  return (
    <Reveal aria-labelledby="shortcuts-title" className="container-page pt-xl pb-3xl lg:pb-4xl">
      <h2 id="shortcuts-title" className="sr-only">
        {t('home.shortcuts.title')}
      </h2>
      <div className="flex flex-wrap items-center gap-sm">
        <span aria-hidden="true" className="me-sm font-label text-label-md text-graphite-500">
          {t('home.shortcuts.eyebrow')}
        </span>
        {chips.map((c) => (
          <Link
            key={c.key}
            to={c.to}
            className="inline-flex h-11 items-center gap-sm rounded-sm bg-graphite-100 px-base font-label text-label-md text-navy-900 transition-colors duration-tap outline-none hover:bg-blue-600 hover:text-white focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98]"
          >
            {t(`home.shortcuts.${c.key}`)}
            <span className="num text-graphite-500 [a:hover_&]:text-white/80">{c.count}</span>
          </Link>
        ))}
      </div>
    </Reveal>
  )
}
