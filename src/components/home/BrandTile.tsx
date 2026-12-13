import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { useLocalePath } from '@/hooks/useLang'
import type { BrandStock } from '@/lib/catalogue/home'

/** Monochrome brand tile: name + live stock count → /marques/:brand. */
export function BrandTile({ item: { brand, count } }: { item: BrandStock }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  return (
    <Link
      to={lp(`/marques/${brand.slug}`)}
      className="flex min-h-[72px] w-full min-w-0 flex-col items-center justify-center gap-xs rounded border border-graphite-100 bg-white p-sm text-center transition-colors duration-tap outline-none hover:border-blue-600 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98] lg:p-base"
    >
      <span dir="ltr" className="w-full truncate font-label text-label-md font-semibold text-navy-900 lg:font-headline lg:text-headline-sm-mobile lg:font-semibold">
        {brand.name}
      </span>
      <span className="font-label text-label-sm text-graphite-500">
        <span aria-hidden="true" className="num lg:hidden">
          {count}
        </span>
        <span className="max-lg:sr-only">{t('home.brands.count', { count })}</span>
      </span>
    </Link>
  )
}
