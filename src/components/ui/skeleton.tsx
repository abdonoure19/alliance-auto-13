import { cn } from '@/lib/utils'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('animate-pulse rounded-sm bg-graphite-100 dark:bg-navy-800', className)}
      {...props}
    />
  )
}

export { Skeleton }
