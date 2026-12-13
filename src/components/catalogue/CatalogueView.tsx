import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/shared/States'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import { VehicleCard, VehicleCardSkeleton, VehicleGrid } from '@/components/vehicle/VehicleCard'
import { useCatalogueFilters } from '@/hooks/useCatalogueFilters'
import { useScrollHeader } from '@/hooks/useScrollHeader'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { useCatalogue } from '@/hooks/useVehicles'
import { type EventProps, track } from '@/lib/analytics'
import {
  activeFilterCount,
  clearFilters,
  filterVehicles,
  type Filters,
  type LockedFilters,
  PAGE_SIZE,
} from '@/lib/catalogue/filters'
import type { CatalogueSnapshot } from '@/lib/data/types'
import { trackContactClick } from '@/lib/leads'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/whatsapp'

import { ActiveFilterChips } from './ActiveFilterChips'
import { FilterPanel } from './FilterPanel'
import { FilterSheet } from './FilterSheet'
import { SortSelect, SortSheet } from './SortControls'
import { type FilterChip, useFilterChips } from './useFilterChips'

interface CatalogueViewProps {
  title: string
  eyebrow?: string
  locked?: LockedFilters
}

/**
 * Catalogue (Stitch catalogue screens). Desktop: 280px filter sidebar on the inline-start side,
 * 3-column grid, count + chips + sort above. Mobile: sticky search / Filtres (n) / Trier bar,
 * full-height FilterSheet. All state is in the URL (useCatalogueFilters).
 */
export function CatalogueView({ title, eyebrow, locked = {} }: CatalogueViewProps) {
  const { t } = useTranslation(['catalogue', 'common'])
  const { data: snapshot, isPending, isError, refetch } = useCatalogue()
  const { filters, setFilters } = useCatalogueFilters(locked)
  const { hidden: headerHidden } = useScrollHeader(80, 56)
  const chips = useFilterChips(filters, snapshot, locked)

  const results = useMemo(() => (snapshot ? filterVehicles(snapshot.vehicles, filters) : []), [snapshot, filters])
  const shown = results.slice(0, filters.pages * PAGE_SIZE)
  const patch = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }))
  const removeChip = (chip: FilterChip) => patch(chip.remove)
  const clearAll = () => setFilters((f) => clearFilters(f, locked))

  // search event once the filters settle (q without long digit runs: never a phone number)
  const activeCount = activeFilterCount(filters, locked)
  const searchSignal =
    snapshot && (activeCount > 0 || filters.q)
      ? JSON.stringify({ q: filters.q.replace(/\d{5,}/g, '').slice(0, 40), filters: activeCount, results: results.length, sort: filters.sort })
      : null
  useEffect(() => {
    if (!searchSignal) return
    const id = window.setTimeout(() => track('search', { props: JSON.parse(searchSignal) as EventProps }), 1500)
    return () => window.clearTimeout(id)
  }, [searchSignal])

  return (
    <div className="flex-1 bg-graphite-100">
      {/* Mobile sticky search + Filtres + Trier (slides up with the header) */}
      <div
        className={cn(
          'sticky z-30 flex flex-col gap-sm border-b border-silver-300/60 bg-white px-5 py-md transition-[top] duration-sheet ease-sheet lg:hidden',
          headerHidden ? 'top-0' : 'top-14',
        )}
      >
        <SearchField value={filters.q} onChange={(q) => patch({ q })} className="h-11" />
        {snapshot ? (
          <div className="grid grid-cols-2 gap-sm">
            <FilterSheet filters={filters} onApply={setFilters} snapshot={snapshot} locked={locked} />
            <SortSheet value={filters.sort} onChange={(sort) => patch({ sort })} />
          </div>
        ) : (
          <div className="grid h-11 grid-cols-2 gap-sm" aria-hidden="true">
            <div className="animate-pulse rounded-sm bg-graphite-100" />
            <div className="animate-pulse rounded-sm bg-graphite-100" />
          </div>
        )}
      </div>

      <div className="container-page flex flex-col gap-base py-base lg:gap-xl lg:py-2xl">
        {/* Title (+ desktop search) */}
        <div className="flex flex-col gap-xs lg:flex-row lg:items-end lg:justify-between lg:gap-lg">
          <div>
            {eyebrow && <p className="mb-xs hidden font-label text-label-sm text-navy-900 uppercase lg:block">{eyebrow}</p>}
            <h1 className="font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-lg">{title}</h1>
          </div>
          <SearchField value={filters.q} onChange={(q) => patch({ q })} className="hidden h-12 lg:flex lg:w-96" />
        </div>

        <div className="grid items-start gap-xl lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside
            aria-label={t('filters')}
            className="sticky top-[96px] hidden max-h-[calc(100dvh-120px)] overflow-y-auto rounded border border-silver-300/40 bg-white p-lg shadow-soft lg:block"
          >
            <div className="mb-lg flex items-center justify-between border-b border-graphite-100 pb-md">
              <h2 className="font-headline text-headline-sm-mobile text-navy-900">{t('filters')}</h2>
              <button type="button" onClick={clearAll} className="font-label text-label-sm text-blue-600 hover:underline">
                {t('reset')}
              </button>
            </div>
            {snapshot ? (
              <FilterPanel filters={filters} onChange={patch} snapshot={snapshot} locked={locked} />
            ) : (
              <div className="flex flex-col gap-base" aria-hidden="true">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="h-16 animate-pulse rounded-sm bg-graphite-100" />
                ))}
              </div>
            )}
          </aside>

          <section aria-labelledby="results-count" className="flex min-w-0 flex-col gap-base lg:gap-lg">
            <div className="flex flex-col gap-sm lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-base lg:rounded lg:border lg:border-silver-300/40 lg:bg-white lg:p-base">
              <div className="flex flex-wrap items-center justify-between gap-sm lg:justify-start">
                <p id="results-count" aria-live="polite" className="font-label text-label-md font-semibold text-navy-900 tabular-nums">
                  {snapshot ? t('found', { count: results.length }) : t('common:states.loading')}
                </p>
                {chips.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="font-label text-label-sm text-navy-900 underline underline-offset-4 lg:hidden"
                  >
                    {t('clearAll')}
                  </button>
                )}
                <ActiveFilterChips chips={chips} onRemove={removeChip} className="hidden lg:flex" />
              </div>
              <div className="hidden lg:block">
                <SortSelect value={filters.sort} onChange={(sort) => patch({ sort })} />
              </div>
              <ActiveFilterChips chips={chips} onRemove={removeChip} className="lg:hidden" />
            </div>

            {isPending ? (
              <VehicleGrid>
                {Array.from({ length: 6 }, (_, i) => (
                  <VehicleCardSkeleton key={i} />
                ))}
              </VehicleGrid>
            ) : isError ? (
              <ErrorState onRetry={() => void refetch()} />
            ) : results.length === 0 ? (
              <NoResults filters={filters} chips={chips} snapshot={snapshot} onPatch={patch} />
            ) : (
              <>
                <VehicleGrid>
                  {shown.map((v, i) => (
                    <VehicleCard key={v.id} vehicle={v} priority={i < 2} />
                  ))}
                </VehicleGrid>
                {shown.length < results.length && (
                  <Button
                    variant="outline"
                    className="w-full border-navy-900 lg:mx-auto lg:w-auto lg:min-w-[20rem]"
                    onClick={() => setFilters((f) => ({ ...f, pages: f.pages + 1 }))}
                  >
                    {t('loadMore')} (<span className="num">{shown.length}</span>&nbsp;/&nbsp;
                    <span className="num">{results.length}</span>)
                  </Button>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

/** Debounced free-text search (marque, modèle, version, référence AA13-…). */
function SearchField({ value, onChange, className }: { value: string; onChange: (q: string) => void; className?: string }) {
  const { t } = useTranslation('catalogue')
  const [text, setText] = useState(value)
  const timer = useRef<number | undefined>(undefined)
  const lastSent = useRef(value)

  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value
      setText(value)
    }
  }, [value])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (q: string) => {
    window.clearTimeout(timer.current)
    lastSent.current = q
    onChange(q)
  }

  return (
    <form
      role="search"
      className={cn('relative flex items-center', className)}
      onSubmit={(e) => {
        e.preventDefault()
        send(text)
        ;(document.activeElement as HTMLElement | null)?.blur()
      }}
    >
      <Search className="pointer-events-none absolute start-md size-5 text-graphite-500" aria-hidden="true" />
      <input
        type="search"
        enterKeyHint="search"
        aria-label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        value={text}
        onChange={(e) => {
          const q = e.target.value
          setText(q)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => send(q), 300)
        }}
        className="size-full rounded-sm border border-silver-300 bg-graphite-100 ps-11 pe-base text-body-md text-navy-900 outline-none placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/30 lg:bg-white"
      />
    </form>
  )
}

/** "Aucun véhicule ne correspond." + the filters whose removal brings the most results back + WhatsApp. */
function NoResults({
  filters,
  chips,
  snapshot,
  onPatch,
}: {
  filters: Filters
  chips: FilterChip[]
  snapshot: CatalogueSnapshot | undefined
  onPatch: (p: Partial<Filters>) => void
}) {
  const { t } = useTranslation('catalogue')
  const { settings } = useSiteSettings()
  const suggestions = useMemo(
    () =>
      snapshot
        ? chips
            .map((chip) => ({ chip, count: filterVehicles(snapshot.vehicles, { ...filters, ...chip.remove }).length }))
            .filter((s) => s.count > 0)
            .sort((a, b) => b.count - a.count)
            .slice(0, 2)
        : [],
    [snapshot, chips, filters],
  )
  const wa = whatsappUrl(settings.whatsapp, t('emptyWhatsappMessage') + chips.map((c) => c.text).join(', '))

  return (
    <div className="flex flex-col items-center gap-base rounded border border-graphite-100 bg-white px-lg py-2xl text-center">
      <p className="font-headline text-headline-sm-mobile text-navy-900">{t('empty')}</p>
      {suggestions.length > 0 && (
        <>
          <p className="text-body-md text-graphite-500">{t('emptyHint')}</p>
          <div className="flex flex-wrap justify-center gap-sm">
            {suggestions.map(({ chip, count }) => (
              <Button key={chip.id} variant="outline" onClick={() => onPatch(chip.remove)}>
                {t('emptyRemove', { label: chip.text })}
                <span className="num text-graphite-500">({count})</span>
              </Button>
            ))}
          </div>
        </>
      )}
      {wa && (
        <Button asChild variant="whatsapp">
          <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp')}>
            <WhatsAppIcon aria-hidden="true" />
            {t('emptyWhatsapp')}
          </a>
        </Button>
      )}
    </div>
  )
}
