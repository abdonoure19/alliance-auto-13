import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { useLocalePath } from '@/hooks/useLang'

/** Discreet consignment callout at the bottom of the homepage without diluting showroom identity. */
export function ConsignmentTeaser() {
  const { t } = useTranslation(['pages', 'common'])
  const lp = useLocalePath()

  return (
    <section className="border-t border-graphite-100 bg-graphite-100/60 py-2xl">
      <div className="container-page flex flex-col items-start justify-between gap-base rounded border border-silver-300/60 bg-white p-lg shadow-soft md:flex-row md:items-center lg:p-xl">
        <div className="max-w-[40rem]">
          <span className="font-label text-label-sm uppercase text-blue-600">{t('pages:consignment.eyebrow')}</span>
          <h2 className="mt-xs font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-sm">
            {t('pages:consignment.teaserTitle')}
          </h2>
          <p className="mt-xs font-body text-body-md text-graphite-700">{t('pages:consignment.teaserBody')}</p>
        </div>
        <Button asChild variant="outline" className="h-12 shrink-0">
          <Link to={lp('/vendre')}>
            <span>{t('common:nav.sellVehicle')}</span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  )
}
