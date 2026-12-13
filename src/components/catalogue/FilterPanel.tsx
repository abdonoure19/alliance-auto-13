import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Slider } from '@/components/ui/slider'
import { useLang } from '@/hooks/useLang'
import {
  AVAILABILITY,
  BODIES,
  facetCounts,
  type Filters,
  FUELS,
  KM_STEPS,
  type LockedFilters,
  priceBounds,
  TRANSMISSIONS,
  yearBounds,
} from '@/lib/catalogue/filters'
import type { CatalogueSnapshot } from '@/lib/data/types'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import { cn } from '@/lib/utils'

import { CheckRow, FilterSection, inputClass, Segmented, selectClass, ToggleChip } from './controls'

interface FilterPanelProps {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  snapshot: CatalogueSnapshot
  locked?: LockedFilters
  className?: string
}

const BRANDS_COLLAPSED = 8
const PRICE_STEP = 100_000

/** Every filter group, used by the desktop sidebar and the mobile FilterSheet. Counts are live. */
export function FilterPanel({ filters: f, onChange, snapshot, locked = {}, className }: FilterPanelProps) {
  const { t } = useTranslation(['catalogue', 'common'])
  const { vehicles, brands, models } = snapshot
  const [showAllBrands, setShowAllBrands] = useState(false)

  const brandCounts = useMemo(() => facetCounts(vehicles, f, 'brands', (v) => v.brand_slug), [vehicles, f])
  const modelCounts = useMemo(() => facetCounts(vehicles, f, 'model', (v) => v.model_slug), [vehicles, f])
  const fuelCounts = useMemo(() => facetCounts(vehicles, f, 'fuels', (v) => v.fuel), [vehicles, f])
  const gearCounts = useMemo(() => facetCounts(vehicles, f, 'transmissions', (v) => v.transmission), [vehicles, f])
  const bodyCounts = useMemo(() => facetCounts(vehicles, f, 'bodies', (v) => v.body_type), [vehicles, f])
  const availCounts = useMemo(
    () => facetCounts(vehicles, f, 'availability', (v) => (v.status === 'sold' ? null : v.status)),
    [vehicles, f],
  )
  const [yMin, yMax] = useMemo(() => yearBounds(vehicles), [vehicles])
  const years = useMemo(() => Array.from({ length: yMax - yMin + 1 }, (_, i) => yMax - i), [yMin, yMax])

  // Brands with stock (in the current context) first, by count; selected brands always visible.
  const brandList = useMemo(
    () =>
      brands
        .map((b) => ({ ...b, count: brandCounts.get(b.slug) ?? 0 }))
        .filter((b) => b.count > 0 || f.brands.includes(b.slug))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    [brands, brandCounts, f.brands],
  )
  const visibleBrands = showAllBrands ? brandList : brandList.slice(0, BRANDS_COLLAPSED)
  const selectedBrandIds = brands.filter((b) => f.brands.includes(b.slug)).map((b) => b.id)
  const modelList =
    f.brands.length === 1
      ? models
          .filter((m) => selectedBrandIds.includes(m.brand_id))
          .map((m) => ({ ...m, count: modelCounts.get(m.slug) ?? 0 }))
          .filter((m) => m.count > 0 || m.slug === f.model)
      : []

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value])

  return (
    <div className={cn('flex flex-col gap-lg', className)}>
      {!locked.condition && (
        <FilterSection title={t('groups.condition')}>
          <Segmented
            label={t('groups.condition')}
            value={f.condition ?? 'all'}
            onChange={(v) => onChange({ condition: v === 'all' ? null : v })}
            options={[
              { value: 'all', label: t('all') },
              { value: 'new', label: t('common:enums.condition.new') },
              { value: 'used', label: t('common:enums.condition.used') },
            ]}
          />
        </FilterSection>
      )}

      {!locked.brands && (
        <FilterSection title={t('groups.brand')}>
          <div className="flex flex-col">
            {visibleBrands.map((b) => (
              <CheckRow
                key={b.id}
                label={b.name}
                count={b.count}
                checked={f.brands.includes(b.slug)}
                onChange={() => onChange({ brands: toggle(f.brands, b.slug), model: null })}
              />
            ))}
          </div>
          {brandList.length > BRANDS_COLLAPSED && (
            <button
              type="button"
              onClick={() => setShowAllBrands((s) => !s)}
              className="self-start py-xs font-label text-label-md text-blue-600 hover:underline"
            >
              {showAllBrands ? t('showLessBrands') : t('showMoreBrands')}
            </button>
          )}
        </FilterSection>
      )}

      {modelList.length > 0 && (
        <FilterSection title={t('groups.model')}>
          <select
            aria-label={t('groups.model')}
            className={selectClass}
            value={f.model ?? ''}
            onChange={(e) => onChange({ model: e.target.value || null })}
          >
            <option value="">{t('allModels')}</option>
            {modelList.map((m) => (
              <option key={m.id} value={m.slug}>
                {m.name} ({m.count})
              </option>
            ))}
          </select>
        </FilterSection>
      )}

      <FilterSection title={t('groups.price')}>
        <PriceRange filters={f} onChange={onChange} bounds={priceBounds(vehicles)} />
      </FilterSection>

      <FilterSection title={t('groups.year')}>
        <div className="grid grid-cols-2 gap-sm">
          <select
            aria-label={t('yearMin')}
            className={selectClass}
            value={f.yearMin ?? ''}
            onChange={(e) => onChange({ yearMin: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">{t('from')}…</option>
            {years.map((y) => (
              <option key={y} value={y} disabled={f.yearMax != null && y > f.yearMax}>
                {y}
              </option>
            ))}
          </select>
          <select
            aria-label={t('yearMax')}
            className={selectClass}
            value={f.yearMax ?? ''}
            onChange={(e) => onChange({ yearMax: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">{t('to')}…</option>
            {years.map((y) => (
              <option key={y} value={y} disabled={f.yearMin != null && y < f.yearMin}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </FilterSection>

      <FilterSection title={t('groups.mileage')}>
        <select
          aria-label={t('groups.mileage')}
          className={selectClass}
          value={f.kmMax ?? ''}
          onChange={(e) => onChange({ kmMax: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">{t('any')}</option>
          {KM_STEPS.map((km) => (
            <option key={km} value={km}>
              {t('upTo')} {formatNumber(km)} {t('common:spec.kmUnit')}
            </option>
          ))}
        </select>
      </FilterSection>

      <FilterSection title={t('groups.fuel')}>
        <div className="flex flex-wrap gap-xs">
          {FUELS.map((fuel) => (
            <ToggleChip
              key={fuel}
              selected={f.fuels.includes(fuel)}
              count={fuelCounts.get(fuel) ?? 0}
              onToggle={() => onChange({ fuels: toggle(f.fuels, fuel) })}
            >
              {t(`common:enums.fuel.${fuel}`)}
            </ToggleChip>
          ))}
        </div>
      </FilterSection>

      <FilterSection title={t('groups.transmission')}>
        <div className="flex flex-wrap gap-xs">
          {TRANSMISSIONS.map((g) => (
            <ToggleChip
              key={g}
              selected={f.transmissions.includes(g)}
              count={gearCounts.get(g) ?? 0}
              onToggle={() => onChange({ transmissions: toggle(f.transmissions, g) })}
            >
              {t(`common:enums.transmission.${g}`)}
            </ToggleChip>
          ))}
        </div>
      </FilterSection>

      <FilterSection title={t('groups.body')}>
        <div className="flex flex-wrap gap-xs">
          {BODIES.map((b) => (
            <ToggleChip
              key={b}
              selected={f.bodies.includes(b)}
              count={bodyCounts.get(b) ?? 0}
              onToggle={() => onChange({ bodies: toggle(f.bodies, b) })}
            >
              {t(`common:enums.body.${b}`)}
            </ToggleChip>
          ))}
        </div>
      </FilterSection>

      <FilterSection title={t('groups.availability')}>
        <div className="flex flex-wrap gap-xs">
          {AVAILABILITY.map((a) => (
            <ToggleChip
              key={a}
              selected={f.availability.includes(a)}
              count={availCounts.get(a) ?? 0}
              onToggle={() => onChange({ availability: toggle(f.availability, a) })}
            >
              {t(`common:enums.status.${a}`)}
            </ToggleChip>
          ))}
        </div>
      </FilterSection>
    </div>
  )
}

/** Min/max budget: slider + editable fields, with the live "millions" reading. */
function PriceRange({
  filters: f,
  onChange,
  bounds: [lo, hi],
}: {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  bounds: [number, number]
}) {
  const { t } = useTranslation('catalogue')
  const lang = useLang()
  const [range, setRange] = useState<[number, number]>([f.priceMin ?? lo, f.priceMax ?? hi])
  const [text, setText] = useState<[string, string]>(['', ''])
  const [editing, setEditing] = useState<0 | 1 | null>(null)

  // Follow external changes (chip removed, reset, back/forward) without an effect.
  const external = `${f.priceMin}|${f.priceMax}|${lo}|${hi}`
  const [seen, setSeen] = useState(external)
  if (external !== seen) {
    setSeen(external)
    setRange([f.priceMin ?? lo, f.priceMax ?? hi])
  }

  const commit = (next: [number, number]) => {
    const [a, b] = next[0] <= next[1] ? next : [next[1], next[0]]
    onChange({ priceMin: a > lo ? a : null, priceMax: b < hi ? b : null })
  }

  const field = (i: 0 | 1) => {
    const value = editing === i ? text[i] : formatNumber(range[i])
    return (
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        aria-label={i === 0 ? t('priceMin') : t('priceMax')}
        className={cn(inputClass, 'text-end')}
        value={value}
        onFocus={() => {
          setEditing(i)
          setText((s) => (i === 0 ? [String(range[0]), s[1]] : [s[0], String(range[1])]))
        }}
        onChange={(e) => {
          const raw = e.target.value.replace(/\D/g, '').slice(0, 10)
          setText((s) => (i === 0 ? [raw, s[1]] : [s[0], raw]))
          const n = Number(raw || 0)
          setRange((r) => (i === 0 ? [n, r[1]] : [r[0], n]))
        }}
        onBlur={() => {
          setEditing(null)
          const clamped: [number, number] = [Math.max(lo, Math.min(range[0], hi)), Math.max(lo, Math.min(range[1], hi))]
          setRange(clamped)
          commit(clamped)
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
    )
  }

  return (
    <div className="flex flex-col gap-sm">
      <Slider
        min={lo}
        max={hi}
        step={PRICE_STEP}
        minStepsBetweenThumbs={1}
        value={range}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        thumbLabels={[t('priceMin'), t('priceMax')]}
        onValueChange={(v) => setRange([v[0], v[1]])}
        onValueCommit={(v) => commit([v[0], v[1]])}
      />
      <div className="grid grid-cols-2 gap-sm">
        {field(0)}
        {field(1)}
      </div>
      <p className="font-label text-label-sm text-graphite-500" aria-live="polite">
        <span className="num">{formatNumber(toMillions(Math.min(...range)))}</span>
        {' – '}
        <span className="num">{formatNumber(toMillions(Math.max(...range)))}</span> {millionsLabel[lang]}
      </p>
    </div>
  )
}
