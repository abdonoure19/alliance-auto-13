import { useTranslation } from 'react-i18next'

import { useLang } from '@/hooks/useLang'
import { type Filters, type LockedFilters } from '@/lib/catalogue/filters'
import type { CatalogueSnapshot } from '@/lib/data/types'
import { currencyLabel, formatNumber } from '@/lib/price'

export interface FilterChip {
  id: string
  /** Plain text for aria-labels and suggestions */
  text: string
  /** Display (numbers isolated for RTL) */
  label: React.ReactNode
  remove: Partial<Filters>
}

/** One removable chip per active value. Locked route filters (e.g. /neufs) never appear. */
export function useFilterChips(f: Filters, snapshot: CatalogueSnapshot | undefined, locked: LockedFilters = {}): FilterChip[] {
  const { t } = useTranslation(['catalogue', 'common'])
  const lang = useLang()
  const chips: FilterChip[] = []
  const num = (n: number) => <span className="num">{formatNumber(n)}</span>

  if (f.q.trim()) chips.push({ id: 'q', text: `« ${f.q.trim()} »`, label: `« ${f.q.trim()} »`, remove: { q: '' } })
  if (f.condition && !locked.condition) {
    const text = t(`common:enums.condition.${f.condition}`)
    chips.push({ id: 'condition', text, label: text, remove: { condition: null } })
  }
  if (!locked.brands)
    for (const slug of f.brands) {
      const text = snapshot?.brands.find((b) => b.slug === slug)?.name ?? slug
      chips.push({ id: `brand:${slug}`, text, label: text, remove: { brands: f.brands.filter((b) => b !== slug), model: null } })
    }
  if (f.model) {
    const text = snapshot?.models.find((m) => m.slug === f.model)?.name ?? f.model
    chips.push({ id: 'model', text, label: text, remove: { model: null } })
  }
  if (f.priceMin != null || f.priceMax != null) {
    const cur = currencyLabel[lang]
    const text = [f.priceMin != null && `≥ ${formatNumber(f.priceMin)}`, f.priceMax != null && `≤ ${formatNumber(f.priceMax)}`]
      .filter(Boolean)
      .join(' ')
    chips.push({
      id: 'price',
      text: `${text} ${cur}`,
      label: (
        <>
          {f.priceMin != null && <>≥ {num(f.priceMin)} </>}
          {f.priceMax != null && <>≤ {num(f.priceMax)} </>}
          {cur}
        </>
      ),
      remove: { priceMin: null, priceMax: null },
    })
  }
  if (f.yearMin != null || f.yearMax != null) {
    const text = `${f.yearMin ?? '…'} – ${f.yearMax ?? '…'}`
    chips.push({
      id: 'year',
      text,
      label: (
        <>
          <span className="num">{f.yearMin ?? '…'}</span> – <span className="num">{f.yearMax ?? '…'}</span>
        </>
      ),
      remove: { yearMin: null, yearMax: null },
    })
  }
  if (f.kmMax != null)
    chips.push({
      id: 'km',
      text: `≤ ${formatNumber(f.kmMax)} ${t('common:spec.kmUnit')}`,
      label: (
        <>
          ≤ {num(f.kmMax)} {t('common:spec.kmUnit')}
        </>
      ),
      remove: { kmMax: null },
    })
  const each = <T extends string>(list: T[], key: keyof Filters, label: (v: T) => string) => {
    for (const v of list) {
      const text = label(v)
      chips.push({ id: `${String(key)}:${v}`, text, label: text, remove: { [key]: list.filter((x) => x !== v) } })
    }
  }
  each(f.fuels, 'fuels', (v) => t(`common:enums.fuel.${v}`))
  each(f.transmissions, 'transmissions', (v) => t(`common:enums.transmission.${v}`))
  each(f.bodies, 'bodies', (v) => t(`common:enums.body.${v}`))
  each(f.availability, 'availability', (v) => t(`common:enums.status.${v}`))
  return chips
}
