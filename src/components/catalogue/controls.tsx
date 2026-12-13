import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

export const selectClass =
  'h-11 w-full rounded-sm border border-silver-300 bg-white px-md text-body-md text-navy-900 outline-none focus-visible:border-blue-600 focus-visible:ring-[3px] focus-visible:ring-ring/30'

export const inputClass =
  'h-11 w-full rounded-sm border border-silver-300 bg-white px-md text-body-md text-navy-900 tabular-nums outline-none placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:ring-[3px] focus-visible:ring-ring/30'

export function FilterSection({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-sm', className)}>
      <legend className="mb-sm font-label text-label-md font-semibold text-navy-900">{title}</legend>
      {children}
    </fieldset>
  )
}

/** Stitch segmented control: graphite-100 track, navy-900 active. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-xs rounded-sm bg-graphite-100 p-xs">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-10 rounded-sm px-sm font-label text-label-md transition-colors duration-tap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            value === o.value ? 'bg-navy-900 text-white' : 'text-graphite-700 hover:bg-white/70',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Toggle chip (multi-select). Shows the live count; empty options are disabled unless selected. */
export function ToggleChip({
  selected,
  onToggle,
  children,
  count,
}: {
  selected: boolean
  onToggle: () => void
  children: React.ReactNode
  count?: number
}) {
  const disabled = !selected && count === 0
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'inline-flex h-10 items-center gap-xs rounded-sm px-md font-label text-label-md transition-colors duration-tap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40',
        selected ? 'bg-blue-600 text-white' : 'bg-graphite-100 text-graphite-700 hover:bg-silver-300/50',
      )}
    >
      {selected && <Check className="size-4" aria-hidden="true" />}
      {children}
      {count != null && (
        <span className={cn('num text-label-sm', selected ? 'text-white/80' : 'text-graphite-500')}>{count}</span>
      )}
    </button>
  )
}

export function CheckRow({
  checked,
  onChange,
  label,
  count,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  count?: number
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-sm text-body-md text-graphite-700">
      <span className="inline-flex items-center gap-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="size-5 rounded-sm accent-blue-600"
        />
        {label}
      </span>
      {count != null && <span className="num font-label text-label-sm text-graphite-500">{count}</span>}
    </label>
  )
}
