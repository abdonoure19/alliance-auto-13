import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Clock, ImagePlus, Save, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { NotificationPrefsCard, TeamManagementCard, TelegramAndPwaCards } from '@/components/admin/SettingsTeamAndTools'
import { ErrorState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { uploadSiteMedia } from '@/lib/adminContent'
import {
  fetchAdminSiteSettings,
  fetchTeamProfiles,
  fetchTelegramLinks,
  purgeDemoData,
  updateOwnerSiteSettings,
} from '@/lib/adminSettings'
import { fetchWilayas } from '@/lib/data/reference'
import { normalizeDzPhone } from '@/lib/phone'
import { mediaUrl } from '@/lib/supabase'
import type { Lang, OpeningHours, SiteSettingsRow, Socials } from '@/types/database'

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'
const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'

const DAYS: Array<keyof OpeningHours> = ['0', '1', '2', '3', '4', '5', '6']
const CONFIRM_WORD = 'SUPPRIMER'

function OwnerSettingsForm({
  settings,
  wilayas,
  role,
  onSaved,
}: {
  settings: SiteSettingsRow
  wilayas: { code: string; name_fr: string; name_ar: string }[]
  role: 'owner'
  onSaved: () => void
}) {
  const { t } = useTranslation('admin')
  const { language } = useAdminAuth()
  const logoInputRef = useRef<HTMLInputElement>(null)

  const [businessName, setBusinessName] = useState(settings.business_name)
  const [logoPath, setLogoPath] = useState(settings.logo_path ?? '')
  const [phone, setPhone] = useState(settings.phone ?? '')
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp ?? '')
  const [email, setEmail] = useState(settings.email ?? '')
  const [addressFr, setAddressFr] = useState(settings.address_fr ?? '')
  const [addressAr, setAddressAr] = useState(settings.address_ar ?? '')
  const [wilayaCode, setWilayaCode] = useState(settings.wilaya_code ?? '')
  const [mapUrl, setMapUrl] = useState(settings.map_url ?? '')
  const [socials, setSocials] = useState<Socials>(() => ({ ...settings.socials }))
  const [hours, setHours] = useState<OpeningHours>(() => ({ ...settings.hours }))
  const [defaultLang, setDefaultLang] = useState<Lang>(settings.default_language)
  const [demoMode, setDemoMode] = useState(settings.demo_mode)
  const [financingNote, setFinancingNote] = useState(settings.financing_note_enabled)
  const [busy, setBusy] = useState(false)
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [purgeConfirm, setPurgeConfirm] = useState('')

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      setLogoPath(await uploadSiteMedia(f, 'logo'))
    } catch {
      toast.error(t('content.toasts.uploadFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const normPhone = phone.trim() ? normalizeDzPhone(phone) : null
    if (phone.trim() && !normPhone) {
      toast.error(t('settings.team.invalidPhone'))
      return
    }
    const normWa = whatsapp.trim() ? normalizeDzPhone(whatsapp) : null
    if (whatsapp.trim() && (!normWa || !/^\+213[567]\d{8}$/.test(normWa))) {
      toast.error(t('settings.identity.invalidWhatsapp'))
      return
    }

    setBusy(true)
    try {
      await updateOwnerSiteSettings(role, {
        business_name: businessName.trim() || 'ALLIANCE AUTO 13',
        logo_path: logoPath.trim() || null,
        phone: normPhone,
        whatsapp: normWa,
        email: email.trim() || null,
        address_fr: addressFr.trim() || null,
        address_ar: addressAr.trim() || null,
        wilaya_code: wilayaCode || null,
        map_url: mapUrl.trim() || null,
        socials,
        hours,
        default_language: defaultLang,
        demo_mode: demoMode,
        financing_note_enabled: financingNote,
      })
      onSaved()
      toast.success(t('settings.toasts.saved'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handlePurge = async () => {
    setBusy(true)
    try {
      const res = await purgeDemoData(role)
      setDemoMode(false)
      setPurgeOpen(false)
      setPurgeConfirm('')
      onSaved()
      toast.success(t('settings.toasts.demoPurged', { vehicles: res.vehicles_deleted, social: res.social_deleted }))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const emptyHint = (val: string) =>
    !val.trim() ? <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('settings.identity.emptyPublicHint')}</span> : null

  return (
    <>
      <form onSubmit={handleSave} className="flex flex-col gap-lg">
        {/* Identity & Contacts */}
        <section className={cardClass}>
          <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.identity.title')}</h2>

          <div className="flex flex-wrap items-center gap-base">
            <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => logoInputRef.current?.click()}>
              <ImagePlus className="size-4" aria-hidden="true" />
              <span>{t('settings.identity.uploadLogo')}</span>
            </Button>
            <input ref={logoInputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => void handleLogoUpload(e)} />
            {logoPath && <img src={mediaUrl(logoPath, 'site-media') ?? logoPath} alt="" className="size-12 rounded-full object-cover" />}
          </div>

          <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
            <div className="flex flex-col gap-xs">
              <label htmlFor="set-name" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.businessName')}
              </label>
              <input id="set-name" className={inputClass} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-lang" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.defaultLang')}
              </label>
              <select id="set-lang" className={inputClass} value={defaultLang} onChange={(e) => setDefaultLang(e.target.value as Lang)}>
                <option value="fr">Français</option>
                <option value="ar">العربية</option>
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-phone" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.phone')}
              </label>
              <input id="set-phone" dir="ltr" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+213..." />
              {emptyHint(phone)}
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-wa" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.whatsapp')}
              </label>
              <input id="set-wa" dir="ltr" className={inputClass} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+2135..." />
              {emptyHint(whatsapp)}
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-email" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('login.email')}
              </label>
              <input id="set-email" type="email" dir="ltr" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
              {emptyHint(email)}
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-wilaya" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('vehicles.fields.wilaya')}
              </label>
              <select id="set-wilaya" className={inputClass} value={wilayaCode} onChange={(e) => setWilayaCode(e.target.value)}>
                <option value="">{t('vehicles.wizard.choose')}</option>
                {wilayas.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} — {language === 'ar' ? w.name_ar : w.name_fr}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-addr-fr" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.addressFr')}
              </label>
              <input id="set-addr-fr" dir="ltr" className={inputClass} value={addressFr} onChange={(e) => setAddressFr(e.target.value)} />
              {emptyHint(addressFr)}
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-addr-ar" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.addressAr')}
              </label>
              <input id="set-addr-ar" dir="rtl" className={inputClass} value={addressAr} onChange={(e) => setAddressAr(e.target.value)} />
            </div>

            <div className="flex flex-col gap-xs sm:col-span-2">
              <label htmlFor="set-map" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.identity.mapUrl')}
              </label>
              <input id="set-map" type="url" dir="ltr" className={inputClass} value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} placeholder="https://maps.google.com/..." />
              {emptyHint(mapUrl)}
            </div>

            {(['tiktok', 'instagram', 'facebook', 'youtube'] as const).map((net) => (
              <div key={net} className="flex flex-col gap-xs">
                <label htmlFor={`set-soc-${net}`} className="font-label text-label-md capitalize text-navy-900 dark:text-white">
                  {net}
                </label>
                <input
                  id={`set-soc-${net}`}
                  type="url"
                  dir="ltr"
                  className={inputClass}
                  value={socials[net] ?? ''}
                  onChange={(e) => setSocials((prev) => ({ ...prev, [net]: e.target.value.trim() || undefined }))}
                />
              </div>
            ))}
          </div>

          <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
            <input
              type="checkbox"
              className="size-5 accent-blue-600"
              checked={financingNote}
              onChange={(e) => setFinancingNote(e.target.checked)}
            />
            <span>{t('settings.identity.financingNote')}</span>
          </label>
        </section>

        {/* Opening Hours */}
        <section className={cardClass}>
          <div className="flex items-center gap-sm">
            <Clock className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.hours.title')}</h2>
          </div>
          <div className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
            {DAYS.map((day) => {
              const slot = hours[day]?.[0] ?? null
              const isOpen = Boolean(slot)
              return (
                <div key={day} className="flex flex-wrap items-center justify-between gap-sm py-sm">
                  <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
                    <input
                      type="checkbox"
                      className="size-5 accent-blue-600"
                      checked={isOpen}
                      onChange={(e) => {
                        setHours((prev) => ({
                          ...prev,
                          [day]: e.target.checked ? [{ open: '09:00', close: '18:00' }] : null,
                        }))
                      }}
                    />
                    <span>{t(`settings.hours.days.${day}`)}</span>
                  </label>

                  {isOpen && slot ? (
                    <div className="flex items-center gap-xs" dir="ltr">
                      <input
                        type="time"
                        value={slot.open}
                        aria-label={`${t(`settings.hours.days.${day}`)} open`}
                        onChange={(e) =>
                          setHours((prev) => ({
                            ...prev,
                            [day]: [{ open: e.target.value, close: slot.close }],
                          }))
                        }
                        className="h-11 rounded-sm border border-silver-300 bg-white px-sm text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
                      />
                      <span>—</span>
                      <input
                        type="time"
                        value={slot.close}
                        aria-label={`${t(`settings.hours.days.${day}`)} close`}
                        onChange={(e) =>
                          setHours((prev) => ({
                            ...prev,
                            [day]: [{ open: slot.open, close: e.target.value }],
                          }))
                        }
                        className="h-11 rounded-sm border border-silver-300 bg-white px-sm text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
                      />
                    </div>
                  ) : (
                    <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('settings.hours.closed')}</span>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Demo Mode & Purge */}
        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.demo.title')}</h2>
              <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('settings.demo.body')}</p>
            </div>
            <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
              <input
                type="checkbox"
                className="size-5 accent-blue-600"
                checked={demoMode}
                onChange={(e) => setDemoMode(e.target.checked)}
              />
              <span>{t('settings.demo.toggleLabel')}</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-sm border-t border-graphite-100 pt-sm dark:border-navy-800">
            <span className="font-label text-label-sm text-danger">{t('settings.demo.purgeHint')}</span>
            <Button type="button" variant="destructive" className="h-11" disabled={busy} onClick={() => setPurgeOpen(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
              <span>{t('settings.demo.purgeBtn')}</span>
            </Button>
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" disabled={busy} className="h-12 px-xl">
            <Save className="size-4" aria-hidden="true" />
            <span>{t('actions.save')}</span>
          </Button>
        </div>
      </form>

      {/* Purge Confirmation Dialog */}
      <Dialog open={purgeOpen} onOpenChange={setPurgeOpen}>
        <DialogContent closeLabel={t('actions.close')}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-sm text-danger">
              <AlertTriangle className="size-5" aria-hidden="true" />
              <span>{t('settings.demo.purgeDialogTitle')}</span>
            </DialogTitle>
            <DialogDescription>{t('settings.demo.purgeDialogBody', { word: CONFIRM_WORD })}</DialogDescription>
          </DialogHeader>

          <input
            type="text"
            dir="ltr"
            value={purgeConfirm}
            onChange={(e) => setPurgeConfirm(e.target.value)}
            placeholder={CONFIRM_WORD}
            className={inputClass}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPurgeOpen(false)} disabled={busy}>
              {t('actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy || purgeConfirm.trim().toUpperCase() !== CONFIRM_WORD}
              onClick={() => void handlePurge()}
            >
              {t('settings.demo.purgeConfirmBtn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default function AdminSettingsPage() {
  const qc = useQueryClient()
  const { role, user, profile } = useAdminAuth()

  const settingsQ = useQuery({
    queryKey: ['admin', 'site-settings'],
    enabled: role === 'owner',
    queryFn: fetchAdminSiteSettings,
  })
  const wilayasQ = useQuery({
    queryKey: ['wilayas'],
    enabled: role === 'owner',
    queryFn: fetchWilayas,
    staleTime: Infinity,
  })
  const profilesQ = useQuery({
    queryKey: ['admin', 'profiles'],
    enabled: role === 'owner' || role === 'admin',
    queryFn: fetchTeamProfiles,
  })
  const tgQ = useQuery({
    queryKey: ['admin', 'telegram-links', role ?? 'none', user?.id ?? 'none'],
    enabled: Boolean(user?.id && role),
    queryFn: () => fetchTelegramLinks(role!, user!.id),
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'site-settings'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'profiles'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'telegram-links'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'content'] })
    void qc.invalidateQueries({ queryKey: ['site-settings'] })
    void qc.invalidateQueries({ queryKey: ['vehicles'] })
    void qc.invalidateQueries({ queryKey: ['content'] })
  }

  if (profilesQ.isLoading || (role === 'owner' && (settingsQ.isLoading || wilayasQ.isLoading))) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    )
  }

  if (profilesQ.isError || (role === 'owner' && settingsQ.isError)) {
    return <ErrorState onRetry={() => void Promise.all([profilesQ.refetch(), settingsQ.refetch()])} />
  }

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-lg">
      {role === 'owner' && settingsQ.data && (
        <OwnerSettingsForm
          key={settingsQ.data.updated_at}
          settings={settingsQ.data}
          wilayas={wilayasQ.data ?? []}
          role="owner"
          onSaved={invalidate}
        />
      )}

      {(role === 'owner' || role === 'admin') && user && (
        <TeamManagementCard
          profiles={profilesQ.data ?? []}
          actorId={user.id}
          actorRole={role}
          onChanged={invalidate}
        />
      )}

      {user && (
        <NotificationPrefsCard
          userId={user.id}
          initialPrefs={(profile?.notification_prefs as Record<string, string[]>) ?? {}}
        />
      )}

      {user && role && (
        <TelegramAndPwaCards
          actorId={user.id}
          actorRole={role}
          links={tgQ.data ?? []}
          onLinksChanged={() => void qc.invalidateQueries({ queryKey: ['admin', 'telegram-links'] })}
        />
      )}
    </div>
  )
}
