import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  id: string
  eyebrow?: string
  title: string
  action?: { to: string; label: string }
  aside?: React.ReactNode
  dark?: boolean
  className?: string
}

/** Stitch section heading: eyebrow (label-sm caps) + headline-lg, optional link on the inline-end side. */
export function SectionHeader({ id, eyebrow, title, action, aside, dark, className }: SectionHeaderProps) {
  return (
    <div className={cn('mb-lg flex flex-wrap items-end justify-between gap-x-lg gap-y-sm lg:mb-xl', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className={cn('mb-xs font-label text-label-sm uppercase', dark ? 'text-blue-300' : 'text-blue-600')}>{eyebrow}</p>
        )}
        <h2
          id={id}
          className={cn('font-headline text-headline-lg-mobile lg:text-headline-lg', dark ? 'text-white' : 'text-navy-900')}
        >
          {title}
        </h2>
      </div>
      {aside}
      {action && (
        <Link
          to={action.to}
          className="inline-flex min-h-11 items-center gap-xs font-label text-label-md text-blue-600 transition-colors duration-tap hover:text-blue-500"
        >
          {action.label}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
