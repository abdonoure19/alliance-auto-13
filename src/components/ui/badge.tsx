import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Stitch badges: 4px radius, label-sm, uppercase (neutralised in Arabic).
 * Neuf = blue-600 · Occasion = navy-900 · Disponible = success · Réservé = warning ·
 * Vendu = danger · Négociable = outline · DÉMO = dashed outline.
 */
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-xs rounded-sm px-sm py-xs font-label text-label-sm whitespace-nowrap',
  {
    variants: {
      variant: {
        new: 'bg-blue-600 text-white uppercase',
        used: 'bg-navy-900 text-white uppercase',
        available: 'bg-success text-navy-950 uppercase', // navy text: white on success fails AA (3.4:1)
        reserved: 'bg-warning text-navy-950 uppercase',
        sold: 'bg-danger text-white uppercase',
        negotiable: 'border border-silver-300 bg-white text-graphite-700',
        demo: 'border border-dashed border-graphite-500 bg-white/90 text-graphite-700 uppercase',
        latest: 'bg-white text-blue-600 uppercase',
        neutral: 'bg-graphite-100 text-graphite-700',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

type BadgeProps = React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, type BadgeProps }
