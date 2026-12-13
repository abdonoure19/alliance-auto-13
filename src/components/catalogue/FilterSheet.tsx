import { SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  activeFilterCount,
  clearFilters,
  filterVehicles,
  type Filters,
  type LockedFilters,
} from '@/lib/catalogue/filters'
import { track } from '@/lib/analytics'
import type { CatalogueSnapshot } from '@/lib/data/types'

import { FilterPanel } from './FilterPanel'

/**
 * Mobile full-height filter sheet. Edits a draft; the sticky footer shows the live count and
 * applies everything to the URL in one go ("Voir 12 véhicules").
 */
export function FilterSheet({
  filters,
  onApply,
  snapshot,
  locked,
  trigger,
}: {
  filters: Filters
  onApply: (next: Filters) => void
  snapshot: CatalogueSnapshot
  locked: LockedFilters
  /** Custom opener (homepage "Plus de critères"); defaults to the catalogue "Filtres (n)" button */
  trigger?: React.ReactElement
}) {
  const { t } = useTranslation(['catalogue', 'common'])
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)
  const count = useMemo(() => filterVehicles(snapshot.vehicles, draft).length, [snapshot.vehicles, draft])
  const active = activeFilterCount(filters, locked)

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setDraft(filters)
          track('filter_open', { props: { active } })
        }
        setOpen(o)
      }}
    >
      <SheetTrigger asChild>
        {trigger ?? (
          <Button variant="secondary" className="h-11 md:h-11">
            <SlidersHorizontal aria-hidden="true" />
            {active ? t('filtersCount', { count: active }) : t('filters')}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        closeLabel={t('common:actions.close')}
        className="h-dvh max-h-dvh gap-0 rounded-none border-none pt-safe pb-0"
      >
        <div className="flex h-14 shrink-0 items-center gap-base border-b border-graphite-100 ps-5 pe-14">
          <SheetTitle className="flex-1">{t('filters')}</SheetTitle>
          <button
            type="button"
            onClick={() => setDraft((d) => clearFilters(d, locked))}
            className="h-11 font-label text-label-md text-blue-600"
          >
            {t('reset')}
          </button>
        </div>
        <SheetDescription className="sr-only">{t('searchLabel')}</SheetDescription>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-lg">
          <FilterPanel
            filters={draft}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            snapshot={snapshot}
            locked={locked}
          />
        </div>
        <div className="shrink-0 border-t border-graphite-100 bg-white px-5 pt-md pb-[calc(12px+env(safe-area-inset-bottom))] shadow-bar">
          <Button
            className="w-full"
            onClick={() => {
              onApply(draft)
              setOpen(false)
            }}
          >
            {t('showResults', { count })}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
