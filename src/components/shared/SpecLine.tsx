import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { Fuel, Transmission, VehicleCondition } from '@/types/database'

interface SpecLineProps {
  year?: number | null
  mileageKm?: number | null
  condition?: VehicleCondition | null
  fuel?: Fuel | null
  transmission?: Transmission | null
  className?: string
}

/** "2021 · 48 000 km · Diesel · Auto" — figures before adjectives. New cars show "Neuf" instead of 0 km. */
export function SpecLine({ year, mileageKm, condition, fuel, transmission, className }: SpecLineProps) {
  const { t } = useTranslation()
  const parts: React.ReactNode[] = []
  if (year) parts.push(<span className="num">{year}</span>)
  if (condition === 'new') parts.push(t('spec.new'))
  else if (mileageKm != null)
    parts.push(
      <>
        <span className="num">{formatNumber(mileageKm)}</span> {t('spec.kmUnit')}
      </>,
    )
  if (fuel) parts.push(t(`enums.fuel.${fuel}`))
  if (transmission) parts.push(t(`enums.transmissionShort.${transmission}`))

  return (
    <p className={cn('font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300', className)}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          {part}
        </Fragment>
      ))}
    </p>
  )
}
