import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeDzMobile } from '@shared/rules.ts'
import { CircleAlert } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'

import { SearchableSelect } from '@/components/admin/SearchableSelect'
import { inputClass } from '@/components/catalogue/controls'
import { LeadSuccess } from '@/components/forms/LeadSuccess'
import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { Button } from '@/components/ui/button'
import { useWilayas } from '@/hooks/useContent'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useCatalogue } from '@/hooks/useVehicles'
import { track } from '@/lib/analytics'
import { type LeadErrorCode, LeadSubmitError, submitLead } from '@/lib/leads'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'
import { cn } from '@/lib/utils'
import type { Fuel, Transmission } from '@/types/database'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FUELS: Fuel[] = ['essence', 'diesel', 'gpl', 'hybride', 'electrique']
const TRANSMISSIONS: Transmission[] = ['manuelle', 'automatique']
const DEFAULT_YEAR = new Date().getFullYear() - 2

const toDzMobile = (v: string) => normalizeDzMobile(v) ?? normalizeDzMobile(`0${v.replace(/[\s.\-()]/g, '')}`)

const sellSchema = z.object({
  brand_id: z.string().min(1, 'required'),
  model_text: z.string().trim().min(1, 'required').max(80, 'tooLong'),
  version: z.string().trim().max(80, 'tooLong').optional(),
  year: z.coerce.number().int().min(1980, 'invalid').max(2030, 'invalid'),
  mileage_km: z.coerce.number().int().min(0, 'invalid').max(2_000_000, 'invalid'),
  fuel: z.enum(['essence', 'diesel', 'gpl', 'hybride', 'electrique'], { error: 'required' }),
  transmission: z.enum(['manuelle', 'automatique'], { error: 'required' }),
  desired_net_price_dzd: z.coerce.number().int().min(100_000, 'invalid').max(500_000_000, 'invalid'),
  full_name: z.string().trim().min(2, 'required').max(80, 'tooLong'),
  phone: z.string().refine((v) => toDzMobile(v) !== null, 'phone'),
  wilaya_code: z.string().optional(),
  notes: z.string().max(1000, 'tooLong').optional(),
  consent: z.literal(true, 'consent'),
  website: z.string().optional(),
})

type SellFormValues = z.input<typeof sellSchema>
type SellFormParsed = z.output<typeof sellSchema>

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

export default function SellVehiclePage() {
  const { t } = useTranslation(['pages', 'forms', 'common'])
  const lang = useLang()
  const lp = useLocalePath()
  const id = useId()
  const { data: snapshot } = useCatalogue()
  const { data: wilayas = [] } = useWilayas()
  const [submitError, setSubmitError] = useState<LeadErrorCode | null>(null)
  const [reference, setReference] = useState<string | null | undefined>(undefined)
  const started = useRef(false)

  const form = useForm<SellFormValues, unknown, SellFormParsed>({
    resolver: zodResolver(sellSchema),
    mode: 'onBlur',
    defaultValues: {
      brand_id: '',
      model_text: '',
      version: '',
      year: DEFAULT_YEAR,
      mileage_km: 50000,
      fuel: 'essence',
      transmission: 'manuelle',
      desired_net_price_dzd: '',
      full_name: '',
      phone: '',
      wilaya_code: '',
      notes: '',
      website: '',
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form

  const selectedBrandId = useWatch({ control, name: 'brand_id' })
  const desiredPriceRaw = useWatch({ control, name: 'desired_net_price_dzd' })
  const desiredPriceNum = Number(String(desiredPriceRaw ?? '').replace(/\s+/g, ''))
  const validDesiredPrice = Number.isFinite(desiredPriceNum) && desiredPriceNum > 0 ? Math.round(desiredPriceNum) : null

  const brands = useMemo(() => snapshot?.brands ?? [], [snapshot?.brands])
  const brandOptions = useMemo(
    () => brands.map((b) => ({ value: b.id, label: b.name, keywords: b.slug })),
    [brands],
  )
  const brandModels = useMemo(
    () => (snapshot?.models ?? []).filter((m) => m.brand_id === selectedBrandId),
    [selectedBrandId, snapshot?.models],
  )

  const onFormStart = () => {
    if (started.current) return
    started.current = true
    track('form_start', { props: { type: 'consignment_intake' } })
  }

  const onSubmit = async (values: SellFormParsed) => {
    setSubmitError(null)
    const brand = brands.find((b) => b.id === values.brand_id)
    const matchedModel = brandModels.find((m) => m.name.toLowerCase() === values.model_text.trim().toLowerCase())
    const phone = toDzMobile(values.phone)!

    try {
      const res = await submitLead({
        type: 'consignment_intake',
        full_name: values.full_name,
        phone,
        wilaya_code: values.wilaya_code || undefined,
        message: values.notes || undefined,
        intake_vehicle: {
          brand_id: UUID_RE.test(values.brand_id) ? values.brand_id : undefined,
          brand_name: brand?.name ?? 'Autre',
          model_id: matchedModel?.id && UUID_RE.test(matchedModel.id) ? matchedModel.id : undefined,
          model_name: matchedModel?.name ?? values.model_text.trim(),
          version: values.version?.trim() || undefined,
          year: values.year,
          mileage_km: values.mileage_km,
          fuel: values.fuel,
          transmission: values.transmission,
          desired_net_price_dzd: values.desired_net_price_dzd,
          condition: 'used',
          notes: values.notes?.trim() || undefined,
        },
        consent: true,
        language: lang,
        website: values.website,
      })

      track('form_submit', { props: { type: 'consignment_intake' } })
      setReference(res.reference)
      if (res.simulated) toast.info(t('forms:simulated'))
    } catch (e) {
      setSubmitError(e instanceof LeadSubmitError ? e.code : 'server')
    }
  }

  const canonicalPath = lp('/vendre')
  const jsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('common:nav.home'), path: lp('/') },
      { name: t('pages:consignment.title'), path: canonicalPath },
    ],
    resolveSiteOrigin(),
  )

  const steps = [
    { num: t('pages:consignment.steps.step1Num'), title: t('pages:consignment.steps.step1Title'), body: t('pages:consignment.steps.step1Body') },
    { num: t('pages:consignment.steps.step2Num'), title: t('pages:consignment.steps.step2Title'), body: t('pages:consignment.steps.step2Body') },
    { num: t('pages:consignment.steps.step3Num'), title: t('pages:consignment.steps.step3Title'), body: t('pages:consignment.steps.step3Body') },
  ]

  const errMsg = (msg?: string) => (msg ? t(`forms:errors.${msg}`, { defaultValue: t('forms:errors.required') }) : undefined)

  return (
    <>
      <Seo
        title={t('pages:consignment.title')}
        description={t('pages:consignment.subtitle')}
        canonicalPath={canonicalPath}
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow={t('pages:consignment.eyebrow')}
        title={t('pages:consignment.title')}
      >
        <p className="max-w-[44rem] font-body text-body-lg text-silver-300">{t('pages:consignment.subtitle')}</p>
      </PageHeader>

      {/* 3-Step Value Proposition */}
      <section className="bg-navy-900 py-2xl text-white">
        <div className="container-page grid grid-cols-1 gap-base md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col gap-sm rounded border border-silver-300/30 bg-navy-800 p-lg">
              <span className="font-display text-headline-md italic text-blue-500">
                <bdi className="num">{s.num}</bdi>
              </span>
              <h2 className="font-headline text-headline-sm text-white">{s.title}</h2>
              <p className="font-body text-body-md text-silver-300">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Consignment Intake Form */}
      <section className="py-3xl lg:py-4xl">
        <div className="container-page max-w-[780px]">
          <div className="rounded border border-graphite-100 bg-white p-lg shadow-soft lg:p-xl">
            {reference !== undefined ? (
              <LeadSuccess
                type="consignment_intake"
                reference={reference}
                onAgain={() => {
                  reset()
                  setReference(undefined)
                }}
              />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} onFocus={onFormStart} noValidate className="flex flex-col gap-lg">
                {/* Honeypot */}
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register('website')} />

                <div className="flex flex-col gap-base">
                  <h2 className="font-headline text-headline-sm text-navy-900">{t('pages:consignment.form.vehicleSection')}</h2>

                  <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
                    <div className="flex flex-col gap-xs">
                      <span className="font-label text-label-md text-navy-900">{t('pages:consignment.form.brand')} *</span>
                      <SearchableSelect
                        options={brandOptions}
                        value={selectedBrandId ?? ''}
                        onChange={(val) => {
                          setValue('brand_id', val, { shouldValidate: true })
                          setValue('model_text', '')
                        }}
                        placeholder={t('pages:consignment.form.brandPlaceholder')}
                        searchPlaceholder={t('common:actions.search')}
                        emptyLabel={t('common:states.emptyTitle')}
                      />
                      {errors.brand_id && <span className="font-label text-label-sm text-danger">{errMsg(errors.brand_id.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-model`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.model')} *
                      </label>
                      <input
                        id={`${id}-model`}
                        type="text"
                        list={`${id}-models-list`}
                        placeholder={t('pages:consignment.form.modelPlaceholder')}
                        className={cn(inputClass, errors.model_text && 'border-danger')}
                        {...register('model_text')}
                      />
                      <datalist id={`${id}-models-list`}>
                        {brandModels.map((m) => (
                          <option key={m.id} value={m.name} />
                        ))}
                      </datalist>
                      {errors.model_text && <span className="font-label text-label-sm text-danger">{errMsg(errors.model_text.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-version`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.version')}{' '}
                        <span className="text-graphite-500">({t('forms:optional')})</span>
                      </label>
                      <input
                        id={`${id}-version`}
                        type="text"
                        placeholder={t('pages:consignment.form.versionPlaceholder')}
                        className={inputClass}
                        {...register('version')}
                      />
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-year`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.year')} *
                      </label>
                      <input
                        id={`${id}-year`}
                        type="number"
                        inputMode="numeric"
                        dir="ltr"
                        className={cn(inputClass, errors.year && 'border-danger')}
                        {...register('year')}
                      />
                      {errors.year && <span className="font-label text-label-sm text-danger">{errMsg(errors.year.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-km`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.mileage')} *
                      </label>
                      <input
                        id={`${id}-km`}
                        type="number"
                        inputMode="numeric"
                        dir="ltr"
                        className={cn(inputClass, errors.mileage_km && 'border-danger')}
                        {...register('mileage_km')}
                      />
                      {errors.mileage_km && <span className="font-label text-label-sm text-danger">{errMsg(errors.mileage_km.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-fuel`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.fuel')} *
                      </label>
                      <select id={`${id}-fuel`} className={inputClass} {...register('fuel')}>
                        {FUELS.map((f) => (
                          <option key={f} value={f}>
                            {t(`common:enums.fuel.${f}`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-tx`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.transmission')} *
                      </label>
                      <select id={`${id}-tx`} className={inputClass} {...register('transmission')}>
                        {TRANSMISSIONS.map((tr) => (
                          <option key={tr} value={tr}>
                            {t(`common:enums.transmission.${tr}`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-price`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.desiredPrice')} *
                      </label>
                      <input
                        id={`${id}-price`}
                        type="number"
                        inputMode="numeric"
                        min={100000}
                        dir="ltr"
                        placeholder={t('pages:consignment.form.desiredPriceHint')}
                        className={cn(inputClass, errors.desired_net_price_dzd && 'border-danger')}
                        {...register('desired_net_price_dzd')}
                      />
                      {validDesiredPrice != null && (
                        <p className="font-label text-label-sm text-blue-600 tabular-nums">
                          <bdi className="num">{formatNumber(validDesiredPrice)}</bdi> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
                          <bdi className="num">{formatNumber(toMillions(validDesiredPrice))}</bdi> {millionsLabel[lang]}
                        </p>
                      )}
                      {errors.desired_net_price_dzd && (
                        <span className="font-label text-label-sm text-danger">{errMsg(errors.desired_net_price_dzd.message)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-base border-t border-graphite-100 pt-lg">
                  <h2 className="font-headline text-headline-sm text-navy-900">{t('pages:consignment.form.ownerSection')}</h2>

                  <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-name`} className="font-label text-label-md text-navy-900">
                        {t('forms:fullName')} *
                      </label>
                      <input
                        id={`${id}-name`}
                        type="text"
                        autoComplete="name"
                        className={cn(inputClass, errors.full_name && 'border-danger')}
                        {...register('full_name')}
                      />
                      {errors.full_name && <span className="font-label text-label-sm text-danger">{errMsg(errors.full_name.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label htmlFor={`${id}-phone`} className="font-label text-label-md text-navy-900">
                        {t('forms:phone')} *
                      </label>
                      <input
                        id={`${id}-phone`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        dir="ltr"
                        placeholder="0555 12 34 56"
                        className={cn(inputClass, errors.phone && 'border-danger')}
                        {...register('phone')}
                      />
                      <span className="font-label text-label-sm text-graphite-500">{t('forms:phoneHint')}</span>
                      {errors.phone && <span className="font-label text-label-sm text-danger">{errMsg(errors.phone.message)}</span>}
                    </div>

                    <div className="flex flex-col gap-xs sm:col-span-2">
                      <label htmlFor={`${id}-wilaya`} className="font-label text-label-md text-navy-900">
                        {t('forms:wilaya')} <span className="text-graphite-500">({t('forms:optional')})</span>
                      </label>
                      <select id={`${id}-wilaya`} className={inputClass} {...register('wilaya_code')}>
                        <option value="">{t('forms:wilayaPlaceholder')}</option>
                        {wilayas.map((w) => (
                          <option key={w.code} value={w.code}>
                            {w.code} — {lang === 'ar' ? w.name_ar : w.name_fr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs sm:col-span-2">
                      <label htmlFor={`${id}-notes`} className="font-label text-label-md text-navy-900">
                        {t('pages:consignment.form.notes')}{' '}
                        <span className="text-graphite-500">({t('forms:optional')})</span>
                      </label>
                      <textarea
                        id={`${id}-notes`}
                        rows={3}
                        placeholder={t('pages:consignment.form.notesPlaceholder')}
                        className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-600/20"
                        {...register('notes')}
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-sm font-body text-body-md text-graphite-700">
                    <input type="checkbox" className="mt-1 size-5 shrink-0 accent-blue-600" {...register('consent')} />
                    <span>
                      <Trans
                        i18nKey="forms:consentWithLink"
                        components={{
                          link: <Link to={lp('/confidentialite')} className="text-blue-600 underline" />,
                        }}
                      />
                    </span>
                  </label>
                  {errors.consent && <span className="font-label text-label-sm text-danger">{errMsg(errors.consent.message)}</span>}
                </div>

                {submitError && (
                  <div role="alert" className="flex items-center gap-sm rounded-sm border border-danger/30 bg-danger/10 p-md font-label text-label-md text-danger">
                    <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
                    <span>{t(`forms:${ERROR_TEXT[submitError]}`)}</span>
                  </div>
                )}

                <Button type="submit" disabled={isSubmitting} className="h-12 w-full sm:w-auto sm:self-start sm:px-xl">
                  {isSubmitting ? t('forms:sending') : t('pages:consignment.cta')}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
