import { zodResolver } from '@hookform/resolvers/zod'
import { availableSlots, bookableDates, normalizeDzMobile, type OpeningHours, SLOT_WINDOWS, type Slot } from '@shared/rules.ts'
import { CircleAlert } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'

import { inputClass } from '@/components/catalogue/controls'
import { Button } from '@/components/ui/button'
import { useWilayas } from '@/hooks/useContent'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { track } from '@/lib/analytics'
import { type LeadErrorCode, type LeadFormType, LeadSubmitError, submitLead } from '@/lib/leads'
import { cn } from '@/lib/utils'

import { LeadSuccess } from './LeadSuccess'

/** Accepts 05/06/07…, +213…, or the 9 national digits typed after the +213 prefix. */
const toDzMobile = (v: string) => normalizeDzMobile(v) ?? normalizeDzMobile(`0${v.replace(/[\s.\-()]/g, '')}`)

function schema(type: LeadFormType) {
  return z.object({
    wilaya_code: z.string().optional(),
    full_name: z.string().trim().min(2, 'required').max(80, 'tooLong'),
    phone: z.string().refine((v) => toDzMobile(v) !== null, 'phone'),
    message: z.string().max(1000, 'tooLong').optional(),
    preferred_date: type === 'test_drive' ? z.string().min(1, 'date') : z.string().optional(),
    preferred_slot: z.enum(['morning', 'afternoon']).optional(),
    consent: z.literal(true, 'consent'),
    website: z.string().optional(),
  })
}
type FormValues = z.infer<ReturnType<typeof schema>>
type FieldKey = keyof FormValues

interface LeadFormProps {
  type: LeadFormType
  vehicleId?: string
  /** "Peugeot 208 Allure 2023" — used in the WhatsApp follow-up message */
  vehicleTitle?: string
  vehicleReference?: string
  onCancel?: () => void
  /** Success screen "Fermer" (dialogs); without it the screen offers a new request */
  onDone?: () => void
  /** Short form (homepage contact block): no wilaya */
  compact?: boolean
  submitLabel?: string
  className?: string
}

const ERROR_TEXT: Record<LeadErrorCode, string> = {
  unavailable: 'notAvailableYet',
  network: 'errors.network',
  server: 'errors.server',
  rate_limited: 'errors.rateLimited',
  invalid: 'errors.invalid',
  closed_day: 'errors.slot',
  date_out_of_range: 'errors.slot',
  slot_unavailable: 'errors.slot',
}

/**
 * Lead form shared by the vehicle dialogs (test drive, purchase, information, "notify me")
 * and the contact blocks. Inline validation on blur, DZ phone with +213 prefix, 58 wilayas,
 * test-drive dates/slots filtered by site_settings.hours, consent, honeypot.
 * Sends to the submit-lead Edge Function; errors keep everything typed.
 */
export function LeadForm({ type, vehicleId, vehicleTitle, vehicleReference, onCancel, onDone, compact, submitLabel, className }: LeadFormProps) {
  const { t } = useTranslation(['forms', 'common'])
  const lang = useLang()
  const lp = useLocalePath()
  const id = useId()
  const { settings } = useSiteSettings()
  const { data: wilayas = [] } = useWilayas()
  const [error, setError] = useState<LeadErrorCode | null>(null)
  const [reference, setReference] = useState<string | null | undefined>(undefined)
  const started = useRef(false)

  const hours = settings.hours as OpeningHours
  const [now] = useState(() => new Date())
  const dates = useMemo(() => (type === 'test_drive' ? bookableDates(hours, now) : []), [type, hours, now])
  const dateLabel = useMemo(
    () => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }),
    [lang],
  )

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    setError: setFieldError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema(type)),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { wilaya_code: '', full_name: '', phone: '', message: '', preferred_date: '', preferred_slot: 'morning', website: '' },
  })
  const selectedDate = useWatch({ control, name: 'preferred_date' })
  const slots: Slot[] = selectedDate ? availableSlots(hours, selectedDate) : ['morning', 'afternoon']

  const onSubmit = handleSubmit(async (v) => {
    setError(null)
    try {
      const result = await submitLead({
        type,
        vehicle_id: vehicleId,
        full_name: v.full_name.trim(),
        phone: toDzMobile(v.phone)!,
        message: v.message?.trim() || undefined,
        wilaya_code: v.wilaya_code || undefined,
        preferred_date: type === 'test_drive' ? v.preferred_date : undefined,
        preferred_slot: type === 'test_drive' ? v.preferred_slot : undefined,
        consent: true,
        language: lang,
        website: v.website,
      })
      track('form_submit', { vehicleId, props: { form: type } })
      if (import.meta.env.DEV && result.simulated) toast.info(t('simulated'))
      setReference(result.reference)
    } catch (e) {
      const code = e instanceof LeadSubmitError ? e.code : 'server'
      if (e instanceof LeadSubmitError && code === 'invalid') {
        for (const f of e.fields) {
          if (f in getValues()) setFieldError(f as FieldKey, { message: f === 'phone' ? 'phone' : f === 'consent' ? 'consent' : 'invalid' })
        }
      }
      setError(code)
    }
  })

  if (reference !== undefined) {
    return (
      <LeadSuccess
        type={type}
        reference={reference}
        vehicleId={vehicleId}
        vehicleTitle={vehicleTitle}
        vehicleReference={vehicleReference}
        onDone={onDone}
        onAgain={() => {
          reset()
          started.current = false
          setReference(undefined)
        }}
        className={className}
      />
    )
  }

  const err = (key: FieldKey) => {
    const code = errors[key]?.message
    if (!code) return null
    return (
      <p id={`${id}-${key}-error`} className="font-label text-label-sm text-danger">
        {t(`errors.${code}`, { defaultValue: t('errors.required') })}
      </p>
    )
  }
  const field = (key: FieldKey) => ({
    id: `${id}-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${id}-${key}-error` : undefined,
  })
  const label = 'font-label text-label-md font-semibold text-navy-900'
  const optional = <span className="font-normal text-graphite-500">({t('optional')})</span>

  return (
    <form
      onSubmit={onSubmit}
      onFocusCapture={() => {
        if (started.current) return
        started.current = true
        track('form_start', { vehicleId, props: { form: type } })
      }}
      noValidate
      className={cn('flex flex-col gap-base', className)}
    >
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
        <div dir="ltr" className="flex">
          <span
            aria-hidden="true"
            className="inline-flex h-11 shrink-0 items-center rounded-s-sm border border-e-0 border-silver-300 bg-graphite-100 px-md font-label text-label-md text-graphite-700 tabular-nums"
          >
            +213
          </span>
          <input
            {...register('phone')}
            {...field('phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="5XX XX XX XX"
            className={cn(inputClass, 'min-w-0 rounded-s-none text-start')}
          />
        </div>
        {err('phone') ?? <p className="font-label text-label-sm text-graphite-500">{t('phoneHint')}</p>}
      </div>

      {!compact && (
        <div className="flex flex-col gap-xs">
          <label htmlFor={`${id}-wilaya_code`} className={label}>
            {t('wilaya')} {optional}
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
        <div className="grid grid-cols-1 gap-sm sm:grid-cols-2">
          <div className="flex flex-col gap-xs">
            <label htmlFor={`${id}-preferred_date`} className={label}>
              {t('preferredDate')}
            </label>
            <select
              {...register('preferred_date', {
                onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                  const open = availableSlots(hours, e.target.value)
                  if (open.length && !open.includes(getValues('preferred_slot') as Slot)) setValue('preferred_slot', open[0])
                },
              })}
              {...field('preferred_date')}
              className={inputClass}
            >
              <option value="">{t('datePlaceholder')}</option>
              {dates.map((d) => (
                <option key={d} value={d}>
                  {dateLabel.format(new Date(`${d}T12:00:00Z`))}
                </option>
              ))}
            </select>
            {err('preferred_date')}
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor={`${id}-preferred_slot`} className={label}>
              {t('slot')}
            </label>
            <select {...register('preferred_slot')} id={`${id}-preferred_slot`} className={inputClass}>
              {slots.map((s) => (
                <option key={s} value={s}>
                  {t(`slots.${s}`)} · {SLOT_WINDOWS[s].start}–{SLOT_WINDOWS[s].end}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {type !== 'notify' && (
        <div className="flex flex-col gap-xs">
          <label htmlFor={`${id}-message`} className={label}>
            {t('message')} {optional}
          </label>
          <textarea
            {...register('message')}
            {...field('message')}
            rows={3}
            maxLength={1000}
            placeholder={t('messagePlaceholder')}
            className={cn(inputClass, 'h-auto py-sm')}
          />
          {err('message')}
        </div>
      )}

      {/* Honeypot: invisible to people, filled by bots, silently dropped by submit-lead */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor={`${id}-website`}>Website</label>
        <input {...register('website')} id={`${id}-website`} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-xs">
        <label className="flex items-start gap-sm text-body-md text-graphite-700">
          <input {...register('consent')} {...field('consent')} type="checkbox" className="mt-1 size-5 shrink-0 accent-blue-600" />
          <span>
            <Trans
              t={t}
              i18nKey="consentWithLink"
              components={{
                link: <Link to={lp('/confidentialite')} target="_blank" rel="noopener" className="text-blue-600 underline underline-offset-2" />,
              }}
            />
          </span>
        </label>
        {err('consent')}
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-sm rounded-sm bg-graphite-100 p-md text-body-md text-navy-900">
          <CircleAlert className={cn('mt-0.5 size-5 shrink-0', error === 'unavailable' ? 'text-warning' : 'text-danger')} aria-hidden="true" />
          {t(ERROR_TEXT[error])}
        </p>
      )}

      <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t('common:actions.cancel')}
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
          {isSubmitting ? t('sending') : (submitLabel ?? t('submit'))}
        </Button>
      </div>
    </form>
  )
}
