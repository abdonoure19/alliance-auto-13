import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '@/lib/utils'

/**
 * Stitch button spec: rounded-sm (4px), label-md type, 48px tall on mobile / 44px desktop,
 * pressed = scale 0.98 + darker, 150ms tap easing. WhatsApp green is reserved for WhatsApp actions.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-sm rounded-sm font-label text-label-md whitespace-nowrap select-none transition-[transform,background-color,color,opacity] duration-tap ease-tap active:scale-[0.98] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-blue-600 text-white hover:bg-blue-500 active:brightness-[0.92]',
        primary: 'bg-blue-600 text-white hover:bg-blue-500 active:brightness-[0.92]',
        secondary: 'bg-navy-900 text-white hover:bg-navy-800 active:brightness-[0.92]',
        outline:
          'border border-silver-300 bg-white text-navy-900 hover:bg-graphite-100 dark:border-silver-300/30 dark:bg-transparent dark:text-white dark:hover:bg-navy-800',
        'outline-dark': 'border border-silver-300/30 bg-transparent text-white hover:bg-navy-800',
        ghost: 'text-navy-900 hover:bg-graphite-100 dark:text-white dark:hover:bg-navy-800',
        whatsapp: 'bg-whatsapp font-semibold text-navy-950 hover:opacity-90 active:brightness-[0.92]',
        destructive: 'bg-danger text-white hover:opacity-90 active:brightness-[0.92]',
        link: 'text-blue-600 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-12 px-lg md:h-11',
        sm: 'h-10 px-md',
        icon: 'size-11',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// shadcn convention: buttonVariants is shared with links styled as buttons
// oxlint-disable-next-line react/only-export-components
export { Button, buttonVariants }
