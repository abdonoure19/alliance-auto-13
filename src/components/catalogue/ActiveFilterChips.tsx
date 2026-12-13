import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import type { FilterChip } from './useFilterChips'

export function ActiveFilterChips({
  chips,
  onRemove,
  onClear,
  className,
}: {
  chips: FilterChip[]
  onRemove: (chip: FilterChip) => void
  onClear?: () => void
  className?: string
}) {
  const { t } = useTranslation('catalogue')
  if (!chips.length) return null
  return (
    <ul aria-label={t('activeFilters')} className={cn('flex flex-wrap items-center gap-sm', className)}>
      {chips.map((chip) => (
        <li key={chip.id}>
          <button
            type="button"
            onClick={() => onRemove(chip)}
            aria-label={t('removeFilter', { label: chip.text })}
            className="inline-flex h-9 items-center gap-xs rounded-sm bg-graphite-100 ps-sm pe-xs font-label text-label-md whitespace-nowrap text-navy-900 transition-colors duration-tap hover:bg-silver-300/60"
          >
            {chip.label}
            <X className="size-4" aria-hidden="true" />
          </button>
        </li>
      ))}
      {onClear && chips.length > 1 && (
        <li>
          <button type="button" onClick={onClear} className="h-9 px-xs font-label text-label-md text-blue-600 underline-offset-4 hover:underline">
            {t('clearAll')}
          </button>
        </li>
      )}
    </ul>
  )
}
