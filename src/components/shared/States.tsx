import type { LucideIcon } from 'lucide-react'
import { CircleAlert, Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: LucideIcon
  /** One action, per the blueprint ("empty states with one action") */
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ title, description, icon: Icon = Inbox, action, className }: EmptyStateProps) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex flex-col items-center gap-base rounded border border-graphite-100 bg-white px-lg py-2xl text-center dark:border-navy-800 dark:bg-navy-900', className)}>
      <Icon className="size-8 text-graphite-500" aria-hidden="true" />
      <div className="flex flex-col gap-xs">
        <p className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{title ?? t('states.emptyTitle')}</p>
        {description && <p className="max-w-prose text-body-md text-graphite-500 dark:text-silver-300">{description}</p>}
      </div>
      {action}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({ title, description, onRetry, className }: ErrorStateProps) {
  const { t } = useTranslation()
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center gap-base rounded border border-danger/30 bg-white px-lg py-2xl text-center dark:bg-navy-900', className)}
    >
      <CircleAlert className="size-8 text-danger" aria-hidden="true" />
      <div className="flex flex-col gap-xs">
        <p className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{title ?? t('states.errorTitle')}</p>
        <p className="max-w-prose text-body-md text-graphite-500 dark:text-silver-300">{description ?? t('states.errorBody')}</p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          {t('actions.retry')}
        </Button>
      )}
    </div>
  )
}
