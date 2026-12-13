import { type ElementType, type ReactNode, useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

interface RevealProps {
  as?: ElementType
  className?: string
  children: ReactNode
  id?: string
  'aria-labelledby'?: string
}

/** Rise 16px + fade (600ms) the first time the block enters the viewport. See `.reveal` in index.css. */
export function Reveal({ as: Tag = 'section', className, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [shown])

  return (
    <Tag ref={ref} data-revealed={shown ? '' : undefined} className={cn('reveal', className)} {...rest}>
      {children}
    </Tag>
  )
}
