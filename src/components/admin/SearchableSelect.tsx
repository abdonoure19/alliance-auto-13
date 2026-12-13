import { Check, ChevronDown, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

export interface SearchableOption {
  value: string
  label: string
  meta?: string
}

export function SearchableSelect({
  id,
  value,
  options,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  disabled,
  onChange,
}: {
  id?: string
  value: string
  options: SearchableOption[]
  placeholder: string
  searchPlaceholder: string
  emptyLabel: string
  disabled?: boolean
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selected = useMemo(() => options.find((o) => o.value === value) ?? null, [options, value])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q) || (o.meta ?? '').toLowerCase().includes(q))
  }, [options, query])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev
            if (next) {
              setQuery('')
              window.setTimeout(() => inputRef.current?.focus(), 0)
            }
            return next
          })
        }}
        className={cn(
          'flex h-12 w-full items-center justify-between gap-sm rounded-sm border border-silver-300 bg-white px-md text-start font-body text-body-md text-navy-900 transition-colors duration-tap focus-visible:border-blue-600 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
        )}
      >
        <span className={cn('truncate', !selected && 'text-graphite-500 dark:text-silver-300')}>
          {selected ? <bdi>{selected.label}</bdi> : placeholder}
        </span>
        <ChevronDown className={cn('size-5 shrink-0 text-graphite-500 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+4px)] z-50 rounded border border-silver-300 bg-white shadow-lifted dark:border-navy-800 dark:bg-navy-900">
          <div className="relative border-b border-graphite-100 p-xs dark:border-navy-800">
            <Search className="pointer-events-none absolute start-md top-1/2 size-4 -translate-y-1/2 text-graphite-500" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-11 w-full rounded-sm bg-graphite-100 ps-9 pe-sm font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:outline-none dark:bg-navy-950 dark:text-white dark:placeholder:text-silver-300"
            />
          </div>
          <ul role="listbox" className="max-h-60 overflow-y-auto py-xs">
            {filtered.length === 0 ? (
              <li className="px-md py-sm font-label text-label-md text-graphite-500 dark:text-silver-300">{emptyLabel}</li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value)
                        setOpen(false)
                      }}
                      className={cn(
                        'flex min-h-11 w-full items-center justify-between gap-sm px-md py-xs text-start font-body text-body-md transition-colors duration-tap hover:bg-graphite-100 dark:hover:bg-navy-800',
                        isSelected && 'bg-blue-600/10 font-semibold text-blue-600 dark:text-blue-300',
                      )}
                    >
                      <span className="truncate">
                        <bdi>{opt.label}</bdi>
                      </span>
                      {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
