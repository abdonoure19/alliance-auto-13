import { Link } from 'react-router'

import logo from '@/assets/brand/logo.jpg'
import { cn } from '@/lib/utils'

/** Official logo (never redrawn) + italic wordmark, as in the Stitch header. */
export function Logo({ to, className, size = 'md' }: { to: string; className?: string; size?: 'sm' | 'md' }) {
  return (
    <Link to={to} className={cn('flex shrink-0 items-center gap-sm', className)} aria-label="ALLIANCE AUTO 13">
      <img
        src={logo}
        alt=""
        width={44}
        height={44}
        className={cn(
          'rounded-full border border-silver-300/40 object-cover',
          size === 'sm' ? 'size-9' : 'size-9 lg:size-11',
        )}
      />
      <span dir="ltr" lang="fr" className="font-display text-[16px] leading-6 font-semibold whitespace-nowrap text-white italic min-[400px]:text-headline-sm-mobile">
        ALLIANCE AUTO 13
      </span>
    </Link>
  )
}
