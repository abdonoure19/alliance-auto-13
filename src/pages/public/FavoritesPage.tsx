import { Heart } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Seo } from '@/components/shared/Seo'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { VehicleCard, VehicleCardSkeleton, VehicleGrid } from '@/components/vehicle/VehicleCard'
import { useFavorites } from '@/hooks/useFavorites'
import { useLocalePath } from '@/hooks/useLang'
import { useCatalogue } from '@/hooks/useVehicles'

/** /favoris — saved vehicles (localStorage), most recently saved first. Vehicles no longer public drop out. */
export default function FavoritesPage() {
  const { t } = useTranslation(['vehicle', 'catalogue', 'common'])
  const lp = useLocalePath()
  const { ids } = useFavorites()
  const { data, isPending, isError, refetch } = useCatalogue()
  const vehicles = useMemo(() => {
    const byId = new Map((data?.vehicles ?? []).map((v) => [v.id, v]))
    return ids.map((id) => byId.get(id)).filter((v) => v !== undefined)
  }, [data, ids])

  return (
    <div className="flex-1 bg-graphite-100">
      <Seo title={t('favoritesTitle')} noindex />
      <div className="container-page flex flex-col gap-base py-lg lg:gap-xl lg:py-2xl">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-lg">{t('favoritesTitle')}</h1>
          {!isPending && vehicles.length > 0 && (
            <p className="font-label text-label-md text-graphite-500">{t('catalogue:results', { count: vehicles.length })}</p>
          )}
        </div>
        {isPending && ids.length > 0 ? (
          <VehicleGrid>
            {ids.slice(0, 6).map((id) => (
              <VehicleCardSkeleton key={id} />
            ))}
          </VehicleGrid>
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={Heart}
            title={t('favoritesTitle')}
            description={t('favoritesEmpty')}
            action={
              <Button asChild>
                <Link to={lp('/vehicules')}>{t('catalogue:favoritesBrowse')}</Link>
              </Button>
            }
          />
        ) : (
          <VehicleGrid>
            {vehicles.map((v, i) => (
              <VehicleCard key={v.id} vehicle={v} priority={i < 2} />
            ))}
          </VehicleGrid>
        )}
      </div>
    </div>
  )
}
