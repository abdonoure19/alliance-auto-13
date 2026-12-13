import { Construction } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/shared/States'

export default function AdminPlaceholderPage({ titleKey, phase }: { titleKey: string; phase: number }) {
  const { t } = useTranslation(['admin', 'common'])
  return (
    <div className="flex flex-col gap-base">
      <h1 className="font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-md">{t(titleKey)}</h1>
      <EmptyState icon={Construction} title={t(titleKey)} description={t('common:placeholder.phase', { phase })} />
    </div>
  )
}
