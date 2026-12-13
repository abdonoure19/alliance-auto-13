import * as React from 'react'
import { Slider as SliderPrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

/**
 * Range slider (Radix): keyboard accessible, RTL aware through `dir`.
 * Thumbs are 24px with a 44px invisible hit area for touch.
 */
function Slider({
  className,
  thumbLabels = [],
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & { thumbLabels?: string[] }) {
  const count = (props.value ?? props.defaultValue ?? [props.min ?? 0]).length
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn('relative flex h-11 w-full touch-none items-center select-none data-disabled:opacity-50', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-graphite-100 dark:bg-navy-800">
        <SliderPrimitive.Range className="absolute h-full bg-blue-600" />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          aria-label={thumbLabels[i]}
          className="relative block size-6 rounded-full border-2 border-blue-600 bg-white shadow-soft transition-[box-shadow] duration-tap outline-none before:absolute before:-inset-2.5 before:content-[''] focus-visible:ring-[4px] focus-visible:ring-ring/40"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
