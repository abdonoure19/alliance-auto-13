import type { ElementType } from 'react'

import { useLang } from '@/hooks/useLang'

interface LocalizedTextProps {
  fr?: string | null
  ar?: string | null
  as?: ElementType
  className?: string
}

/**
 * DB content stored as `_fr` / `_ar`. On /ar with an empty `_ar`, the French text is shown and
 * marked lang="fr" dir="ltr" so it keeps Latin typography and direction. Renders nothing if empty.
 */
export function LocalizedText({ fr, ar, as: Tag = 'span', className }: LocalizedTextProps) {
  const lang = useLang()
  const arText = ar?.trim()
  const frText = fr?.trim()
  const fallback = lang === 'ar' && !arText
  const text = lang === 'ar' ? arText || frText : frText || arText
  if (!text) return null
  return (
    <Tag lang={fallback ? 'fr' : undefined} dir={fallback ? 'ltr' : undefined} className={className}>
      {text}
    </Tag>
  )
}
