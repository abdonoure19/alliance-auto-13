import { ArrowUpDown, Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
} from '@/components/ui/drawer'
import { SORTS, type SortKey } from '@/lib/catalogue/filters'
import { cn } from '@/lib/utils'

export function SortSelect({ value, onChange }: { value: SortKey; onChange: (sort: SortKey) => void }) {
  const { t } = useTranslation('catalogue')
  return (
    <label className="flex items-center gap-sm">
      <span className="font-label text-label-sm whitespace-nowrap text-graphite-500">{t('sortLabel')}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="h-10 rounded-sm border border-silver-300 bg-white px-md font-label text-label-md text-navy-900 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
      >
        {SORTS.map((s) => (
          <option key={s} value={s}>
            {t(`sorts.${s}`)}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Mobile: "Trier" opens a bottom sheet with the 5 options (one tap applies and closes). */
export function SortSheet({ value, onChange }: { value: SortKey; onChange: (sort: SortKey) => void }) {
  const { t } = useTranslation(['catalogue', 'common'])
  const [open, setOpen] = useState(false)
  return (
    <BottomSheet open={open} onOpenChange={setOpen}>
      <BottomSheetTrigger asChild>
        <Button variant="outline" className="h-11 md:h-11">
          <ArrowUpDown aria-hidden="true" />
          {t('sort')}
        </Button>
      </BottomSheetTrigger>
      <BottomSheetContent handleLabel={t('common:sheet.handle')}>
        <BottomSheetHeader>
          <BottomSheetTitle>{t('sortTitle')}</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody className="pb-base">
          <div role="radiogroup" aria-label={t('sortTitle')} className="flex flex-col">
            {SORTS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={value === s}
                onClick={() => {
                  onChange(s)
                  setOpen(false)
                }}
                className={cn(
                  'flex min-h-14 items-center justify-between border-b border-graphite-100 text-start text-body-md last:border-b-0',
                  value === s ? 'font-semibold text-blue-600' : 'text-navy-900',
                )}
              >
                {t(`sorts.${s}`)}
                {value === s && <Check className="size-5" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </BottomSheetBody>
      </BottomSheetContent>
    </BottomSheet>
  )
}
