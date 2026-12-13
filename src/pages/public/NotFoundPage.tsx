import { Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Seo } from '@/components/shared/Seo'
import { Button } from '@/components/ui/button'
import { useLocalePath } from '@/hooks/useLang'

/** 404 — "Cette page a pris un autre virage." + search (latest arrivals added in phase 3). */
export default function NotFoundPage() {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const navigate = useNavigate()

  return (
    <>
      <Seo title={t('notFound.title')} noindex />
      <section className="container-page flex flex-col items-start gap-lg py-3xl lg:py-4xl">
        <p className="num font-display text-headline-md text-blue-600 italic">404</p>
        <h1 className="font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-lg">{t('notFound.title')}</h1>
        <p className="max-w-prose text-body-md text-graphite-500">{t('notFound.body')}</p>
        <form
          role="search"
          className="flex w-full max-w-[32rem] gap-sm"
          onSubmit={(e) => {
            e.preventDefault()
            const q = new FormData(e.currentTarget).get('q')?.toString().trim()
            navigate(lp(q ? `/vehicules?q=${encodeURIComponent(q)}` : '/vehicules'))
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">{t('actions.search')}</span>
            <Search className="pointer-events-none absolute start-md top-1/2 size-5 -translate-y-1/2 text-graphite-500" aria-hidden="true" />
            <input
              name="q"
              type="search"
              placeholder={t('notFound.searchPlaceholder')}
              className="h-12 w-full rounded-sm border border-silver-300 bg-white ps-2xl pe-md text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:ring-[3px] focus-visible:ring-ring/30 focus-visible:outline-none"
            />
          </label>
          <Button type="submit">{t('actions.search')}</Button>
        </form>
      </section>
    </>
  )
}
