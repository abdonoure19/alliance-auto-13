import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { localizePath, storeLang } from '@/i18n/locale'
import { useLang } from '@/hooks/useLang'
import { cn } from '@/lib/utils'

/** "FR / ع" — keeps the same page and query (/vehicules/x?y ↔ /ar/vehicules/x?y). */
export function LanguageSwitch({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  const { t } = useTranslation()
  const { pathname, search, hash } = useLocation()
  const lang = useLang()
  const target = lang === 'ar' ? 'fr' : 'ar'

  return (
    <Link
      to={localizePath(pathname, target) + search + hash}
      onClick={() => storeLang(target)}
      hrefLang={target}
      lang={target}
      aria-label={t('language.switchTo')}
      className={cn(
        'inline-flex h-11 min-w-11 shrink-0 items-center whitespace-nowrap justify-center rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
        tone === 'dark'
          ? 'border-silver-300/30 text-white hover:bg-navy-800'
          : 'border-silver-300 text-navy-900 hover:bg-graphite-100',
        className,
      )}
    >
      <span dir="ltr">FR / ع</span>
    </Link>
  )
}
