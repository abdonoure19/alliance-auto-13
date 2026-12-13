import { Search, SlidersHorizontal } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

import { FilterSheet } from '@/components/catalogue/FilterSheet'
import { Segmented, selectClass } from '@/components/catalogue/controls'
import { Button } from '@/components/ui/button'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useLocalePath } from '@/hooks/useLang'
import { brandStock } from '@/lib/catalogue/home'
import { DEFAULT_FILTERS, type Filters, filterVehicles, listable, serializeFilters } from '@/lib/catalogue/filters'
import type { CatalogueSnapshot } from '@/lib/data/types'
import { cn } from '@/lib/utils'
import type { VehicleCondition } from '@/types/database'

/** Budget steps in millions (centimes): 1 million = 10 000 DA. */
const BUDGET_MILLIONS = [100, 150, 200, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000]

type ConditionChoice = 'all' | VehicleCondition

/**
 * Quick search card overlapping the hero by 32px (desktop) / 24px (mobile). Live, debounced
 * count; submitting opens /vehicules with exactly the phase 2 URL parameters.
 */
export function QuickSearch({ snapshot }: { snapshot: CatalogueSnapshot | undefined }) {
  const { t } = useTranslation(['pages', 'catalogue', 'common'])
  const navigate = useNavigate()
  const lp = useLocalePath()
  const id = useId()
  const [condition, setCondition] = useState<ConditionChoice>('all')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [budget, setBudget] = useState('')

  const filters: Filters = useMemo(
    () => ({
      ...DEFAULT_FILTERS,
      condition: condition === 'all' ? null : condition,
      brands: brand ? [brand] : [],
      model: brand && model ? model : null,
      priceMax: budget ? Number(budget) : null,
    }),
    [condition, brand, model, budget],
  )
  const debounced = useDebouncedValue(filters)
  const count = snapshot ? filterVehicles(snapshot.vehicles, debounced).length : null

  const brands = snapshot ? brandStock(snapshot.vehicles, snapshot.brands) : []
  const models = useMemo(() => {
    if (!snapshot || !brand) return []
    const inStock = new Set(listable(snapshot.vehicles).filter((v) => v.brand_slug === brand).map((v) => v.model_slug))
    const b = snapshot.brands.find((x) => x.slug === brand)
    return snapshot.models.filter((m) => m.brand_id === b?.id && inStock.has(m.slug))
  }, [snapshot, brand])
  const maxPrice = snapshot ? Math.max(0, ...listable(snapshot.vehicles).map((v) => v.price_dzd ?? 0)) : 0
  const budgets = BUDGET_MILLIONS.filter((_, i) => i === 0 || BUDGET_MILLIONS[i - 1] * 10_000 < maxPrice)

  const go = (f: Filters) => {
    const qs = serializeFilters(f).toString()
    void navigate(lp('/vehicules') + (qs ? `?${qs}` : ''))
  }

  const label = 'font-label text-label-sm text-graphite-500 uppercase'
  const conditionControl = (
    <Segmented<ConditionChoice>
      label={t('home.quickSearch.condition')}
      value={condition}
      onChange={setCondition}
      options={[
        { value: 'all', label: t('home.quickSearch.all') },
        { value: 'new', label: t('home.quickSearch.new') },
        { value: 'used', label: t('home.quickSearch.used') },
      ]}
    />
  )
  const brandSelect = (
    <select
      id={`${id}-brand`}
      value={brand}
      onChange={(e) => {
        setBrand(e.target.value)
        setModel('')
      }}
      className={selectClass}
    >
      <option value="">{t('home.quickSearch.brand')}</option>
      {brands.map(({ brand: b, count: n }) => (
        <option key={b.id} value={b.slug}>
          {b.name} ({n})
        </option>
      ))}
    </select>
  )
  const budgetSelect = (
    <select id={`${id}-budget`} value={budget} onChange={(e) => setBudget(e.target.value)} className={selectClass}>
      <option value="">{t('home.quickSearch.budget')}</option>
      {budgets.map((m) => (
        <option key={m} value={m * 10_000}>
          {t('home.quickSearch.millions', { value: m })}
        </option>
      ))}
    </select>
  )
  const submit = (
    <Button type="submit" className="w-full tabular-nums lg:h-12" disabled={count === 0}>
      <Search aria-hidden="true" />
      {count === null ? t('common:actions.seeVehicles') : t('catalogue:showResults', { count })}
    </Button>
  )

  return (
    <section aria-label={t('home.quickSearch.label')} className="relative z-20 container-page -mt-lg lg:-mt-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          go(filters)
        }}
        className="flex flex-col gap-md rounded border border-graphite-100 bg-white p-base shadow-lifted lg:grid lg:grid-cols-12 lg:items-end lg:gap-base lg:p-lg"
      >
        <div className="flex flex-col gap-xs lg:col-span-3">
          <span className={cn(label, 'max-lg:sr-only')}>{t('home.quickSearch.condition')}</span>
          {conditionControl}
        </div>
        <div className="grid grid-cols-2 gap-sm lg:contents">
          <div className="flex min-w-0 flex-col gap-xs lg:col-span-2">
            <label htmlFor={`${id}-brand`} className={cn(label, 'max-lg:sr-only')}>
              {t('home.quickSearch.brand')}
            </label>
            {brandSelect}
          </div>
          <div className="hidden min-w-0 flex-col gap-xs lg:col-span-2 lg:flex">
            <label htmlFor={`${id}-model`} className={label}>
              {t('home.quickSearch.model')}
            </label>
            <select
              id={`${id}-model`}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={!brand}
              className={selectClass}
            >
              <option value="">{brand ? t('home.quickSearch.anyModel') : t('home.quickSearch.pickBrandFirst')}</option>
              {models.map((m) => (
                <option key={m.id} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-w-0 flex-col gap-xs lg:col-span-2">
            <label htmlFor={`${id}-budget`} className={cn(label, 'max-lg:sr-only')}>
              {t('home.quickSearch.budget')}
            </label>
            {budgetSelect}
          </div>
        </div>
        <div className="lg:col-span-3">{submit}</div>
        {snapshot && (
          <div className="lg:hidden">
            <FilterSheet
              filters={filters}
              snapshot={snapshot}
              locked={{}}
              onApply={go}
              trigger={
                <button
                  type="button"
                  className="inline-flex h-11 w-full items-center justify-center gap-xs font-label text-label-md text-blue-600"
                >
                  <SlidersHorizontal className="size-5" aria-hidden="true" />
                  {t('home.quickSearch.moreCriteria')}
                </button>
              }
            />
          </div>
        )}
      </form>
    </section>
  )
}
