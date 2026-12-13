import { useEffect, useState } from 'react'

/**
 * `scrolled`: page scrolled past `threshold` (desktop header turns navy).
 * `hidden`: user is scrolling down past the header height (mobile header slides away,
 * comes back as soon as they scroll up).
 */
export function useScrollHeader(threshold = 80, headerHeight = 56) {
  const [state, setState] = useState({ scrolled: false, hidden: false })

  useEffect(() => {
    let last = window.scrollY
    const update = () => {
      const y = window.scrollY
      const goingDown = y > last + 4
      const goingUp = y < last - 4
      setState((s) => {
        const scrolled = y > threshold
        const hidden = y <= headerHeight ? false : goingDown ? true : goingUp ? false : s.hidden
        return s.scrolled === scrolled && s.hidden === hidden ? s : { scrolled, hidden }
      })
      last = y
    }
    // Cheap handler: setState bails out when nothing changes, so no rAF throttling needed.
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [threshold, headerHeight])

  return state
}
