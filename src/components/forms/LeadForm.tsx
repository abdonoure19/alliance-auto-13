import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { inputClass } from '@/components/catalogue/controls'
import { Button } from '@/components/ui/button'
import { useWilayas } from '@/hooks/useContent'
import { useLang } from '@/hooks/useLang'
import { type LeadFormType, LeadsNotAvailableError, submitLead } from '@/lib/leads'
import { normalizeDzPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'

const tomorrow = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

function schema(type: LeadFormType) {
  return z.object({
    wilaya_code: z.string().optional(),
    full_name: z.string().trim().min(2, 'required').max(80),
    phone: z.string().refine((v) => normalizeDzPhone(v) !== null, 'phone'),
    message: z.string().max(1000).optional(),
    preferred_date:
      type === 'test_drive' ? z.string().refine((v) => !!v && v >= tomorrow(), 'date') : z.string().optional(),
    preferred_slot: z.enum(['morning', 'afternoon']).optional(),
    consent: z.literal(true, 'consent'),
    website: z.string().max(0).optional(),
  })
}
type FormValues = z.infer<ReturnType<typeof schema>>

interface LeadFormProps {
  type: LeadFormType
  vehicleId?: string
  onCancel?: () => void
  /** Contact page: wilaya select (58 wilayas from the `wilayas` table) */
  withWilaya?: boolean
  submitLabel?: string
  className?: string
}

/**
 * Lead form shared by the vehicle dialogs and the contact blocks. Validation is complete
 * (DZ phone, date ≥ tomorrow, consent, honeypot); sending goes through `submitLead`
 * (Edge Function `submit-lead`, phase 4). Nothing is ever inserted from the browser.
 */
export function LeadForm({ type, vehicleId, onCancel, withWilaya, submitLabel, className }: LeadFormProps) {
  const { t } = useTranslation(['forms', 'common'])
  const lang = useLang()
  const id = useId()
  const { data: wilayas = [] } = useWilayas()
  const [status, setStatus] = useState<'idle' | 'unavailable' | 'error'>('idle')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema(type)),
    defaultValues: { wilaya_code: '', full_name: '', phone: '', message: '', preferred_date: '', preferred_slot: 'morning', website: '' },
  })

  const onSubmit = handleSubmit(async (v) => {
    setStatus('idle')
    try {
      await submitLead({
        type,
        vehicle_id: vehicleId,
        full_name: v.full_name.trim(),
        phone: normalizeDzPhone(v.phone)!,
        message: v.message?.trim() || undefined,
        wilaya_code: withWilaya ? v.wilaya_code || undefined : undefined,
        preferred_date: type === 'test_drive' ? v.preferred_date : undefined,
        preferred_slot: type === 'test_drive' ? v.preferred_slot : undefined,
        language: lang,
        website: v.website,
      })
    } catch (e) {
      setStatus(e instanceof LeadsNotAvailableError ? 'unavailable' : 'error')
    }
  })

  const err = (key: keyof FormValues) => {
    const code = errors[key]?.message
    if (!code) return null
    const text = code === 'phone' ? t('errors.phone') : code === 'date' ? t('errors.date') : code === 'consent' ? t('errors.consent') : t('errors.required')
    return (
      <p id={`${id}-${key}-error`} className="font-label text-label-sm text-danger">
        {text}
      </p>
    )
  }
  const field = (key: keyof FormValues) => ({
    id: `${id}-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${id}-${key}-error` : undefined,
  })
  const label = 'font-label text-label-md font-semibold text-navy-900'

  return (
    <form onSubmit={onSubmit} noValidate className={cn('flex flex-col gap-base', className)}>
      <div className="flex flex-col gap-xs">
        <label htmlFor={`${id}-full_name`} className={label}>
          {t('fullName')}
        </label>
        <input {...register('full_name')} {...field('full_name')} autoComplete="name" className={inputClass} />
        {err('full_name')}
      </div>
      <div className="flex flex-col gap-xs">
        <label htmlFor={`${id}-phone`} className={label}>
          {t('phone')}
        </label>
        <input
          {...register('phone')}
          {...field('phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          placeholder="05 / 06 / 07 …"
          className={cn(inputClass, 'text-start rtl:text-end')}
        />
        {err('phone')}
      </div>
      {withWilaya && (
        <div className="flex flex-col gap-xs">
          <label htmlFor={`${id}-wilaya_code`} className={label}>
            {t('wilaya')} <span className="font-normal text-graphite-500">({t('optional')})</span>
          </label>
          <select {...register('wilaya_code')} id={`${id}-wilaya_code`} className={inputClass}>
            <option value="">{t('wilayaPlaceholder')}</option>
            {wilayas.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code} — {lang === 'ar' ? w.name_ar : w.name_fr}
              </option>
            ))}
          </select>
        </div>
      )}
      {type === 'test_drive' && (
        <div className="grid grid-cols-2 gap-sm">
          <div className="flex flex-col gap-xs">
            <label htmlFor={`${id}-preferred_date`} className={label}>
              {t('preferredDate')}
            </label>
            <input {...register('preferred_date')} {...field('preferred_date')} type="date" min={tomorrow()} className={inputClass} />
            {err('preferred_date')}
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor={`${id}-preferred_slot`} className={label}>
              {t('slot')}
            </label>
            <select {...register('preferred_slot')} id={`${id}-preferred_slot`} className={inputClass}>
              <option value="morning">{t('slots.morning')}</option>
              <option value="afternoon">{t('slots.afternoon')}</option>
            </select>
          </div>
        </div>
      )}
      {type !== 'notify' && (
        <div className="flex flex-col gap-xs">
          <label htmlFor={`${id}-message`} className={label}>
            {t('message')} <span className="font-normal text-graphite-500">({t('optional')})</span>
          </label>
          <textarea
            {...register('message')}
            id={`${id}-message`}
            rows={3}
            placeholder={t('messagePlaceholder')}
            className={cn(inputClass, 'h-auto py-sm')}
          />
        </div>
      )}
      {/* Honeypot: invisible to people, filled by bots, rejected by submit-lead */}
      <input {...register('website')} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
      <div className="flex flex-col gap-xs">
        <label className="flex items-start gap-sm text-body-md text-graphite-700">
          <input {...register('consent')} {...field('consent')} type="checkbox" className="mt-1 size-5 shrink-0 accent-blue-600" />
          {t('consent')}
        </label>
        {err('consent')}
      </div>
      {status !== 'idle' && (
        <p role="alert" className="flex items-start gap-sm rounded-sm bg-graphite-100 p-md text-body-md text-navy-900">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          {status === 'unavailable' ? t('notAvailableYet') : t('common:states.errorBody')}
        </p>
      )}
      <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t('common:actions.cancel')}
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel ?? t('submit')}
        </Button>
      </div>
    </form>
  )
}
