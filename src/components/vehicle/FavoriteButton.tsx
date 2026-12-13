import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useFavorites } from '@/hooks/useFavorites'
import { track } from '@/lib/analytics'
import { cn } from '@/lib/utils'

/**
 * Heart toggle. 44px touch target around a 36px white disc (Stitch). Rendered as a sibling of the
 * card link (never nested inside it), so tapping it never opens the vehicle.
 */
export function FavoriteButton({ vehicleId, label, className }: { vehicleId: string; label: string; className?: string }) {
  const { t } = useTranslation('vehicle')
  const { has, toggle } = useFavorites()
  const active = has(vehicleId)
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${active ? t('favoriteRemove') : t('favoriteAdd')} — ${label}`}
      onClick={() => {
        if (!active) track('favorite_add', { vehicleId })
        toggle(vehicleId)
      }}
      className={cn(
        'group/fav inline-flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
    >
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-white text-navy-900 shadow-soft transition-transform duration-tap ease-tap group-active/fav:scale-90">
        <Heart className={cn('size-5', active && 'fill-danger text-danger')} aria-hidden="true" />
      </span>
    </button>
  )
}
