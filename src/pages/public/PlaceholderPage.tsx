import { Construction } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { EmptyState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { useLocalePath } from '@/hooks/useLang'

/** Clean placeholder for pages built in later phases (title + phase note + one action). */
export default function PlaceholderPage({ titleKey, phase }: { titleKey: string; phase: number }) {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const title = t(titleKey)
  return (
    <>
      <Seo title={title} />
      <PageHeader title={title} />
      <div className="container-page py-3xl">
        <EmptyState
          icon={Construction}
          title={title}
          description={t('placeholder.phase', { phase })}
          action={
            <Button asChild variant="outline">
              <Link to={lp('/vehicules')}>{t('actions.seeVehicles')}</Link>
            </Button>
          }
        />
      </div>
    </>
  )
}
