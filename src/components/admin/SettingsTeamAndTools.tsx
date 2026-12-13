import { Bell, BellRing, Copy, KeyRound, MessageCircle, Plus, ShieldCheck, Smartphone, Unlink, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { InstallPwaGuide } from '@/components/admin/InstallPwaGuide'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  generateTelegramLinkCode,
  inviteStaffMember,
  revokeTelegramLink,
  type TelegramCodeResult,
  type TelegramLinkItem,
  updateOwnNotificationPrefs,
  updateStaffMemberRole,
} from '@/lib/adminSettings'
import { normalizeDzPhone } from '@/lib/phone'
import { getWebPushAvailability, isStandaloneMode } from '@/lib/pwa'
import { getActivePushEndpoint, subscribeToWebPush, unsubscribeFromWebPush } from '@/lib/webPush'
import type { Lang, ProfileRow, StaffRole } from '@/types/database'

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'
const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'

const INVITABLE_ROLES: StaffRole[] = ['admin', 'sales', 'content']
const EVENTS = ['new_lead', 'follow_up', 'daily_summary'] as const
const CHANNELS = ['in_app', 'push', 'telegram'] as const

export function TeamManagementCard({
  profiles,
  actorId,
  actorRole,
  onChanged,
}: {
  profiles: ProfileRow[]
  actorId: string
  actorRole: StaffRole
  onChanged: () => void
}) {
  const { t } = useTranslation('admin')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<StaffRole>('sales')
  const [language, setLanguage] = useState<Lang>('fr')
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    let normalizedPhone: string | null = null
    if (phone.trim() !== '') {
      normalizedPhone = normalizeDzPhone(phone)
      if (!normalizedPhone) {
        setErrorMsg(t('settings.team.invalidPhone'))
        return
      }
    }
    setBusy(true)
    try {
      await inviteStaffMember(actorRole, {
        email: email.trim(),
        full_name: fullName.trim(),
        phone: normalizedPhone,
        role,
        language,
      })
      setInviteOpen(false)
      setEmail('')
      setFullName('')
      setPhone('')
      setRole('sales')
      onChanged()
      toast.success(t('settings.toasts.invited'))
    } catch {
      setErrorMsg(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleRoleChange = async (target: ProfileRow, nextRole: StaffRole) => {
    setBusy(true)
    try {
      await updateStaffMemberRole(actorRole, actorId, target.id, { role: nextRole })
      onChanged()
      toast.success(t('settings.toasts.roleUpdated'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleToggleActive = async (target: ProfileRow) => {
    setBusy(true)
    try {
      await updateStaffMemberRole(actorRole, actorId, target.id, { is_active: !target.is_active })
      onChanged()
      toast.success(t('settings.toasts.roleUpdated'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <ShieldCheck className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.team.title')}</h2>
        </div>
        <Button type="button" size="sm" className="h-11" onClick={() => setInviteOpen(true)}>
          <UserPlus className="size-4" aria-hidden="true" />
          <span>{t('settings.team.inviteBtn')}</span>
        </Button>
      </div>

      <div className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
        {profiles.map((p) => {
          const isOwnerRow = p.role === 'owner'
          const isSelf = p.id === actorId
          const protectedRow = isSelf || (isOwnerRow && actorRole !== 'owner') || isOwnerRow
          return (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-sm py-sm">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-xs">
                  <span className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
                    {p.full_name || t(`roles.${p.role}`)}
                  </span>
                  <Badge variant={p.is_active ? 'available' : 'neutral'}>
                    {p.is_active ? t('settings.team.active') : t('settings.team.inactive')}
                  </Badge>
                  <Badge variant="neutral">{p.language.toUpperCase()}</Badge>
                </div>
                {p.phone && (
                  <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                    <bdi>{p.phone}</bdi>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-xs">
                {protectedRow ? (
                  <Badge variant="used">{t(`roles.${p.role}`)}</Badge>
                ) : (
                  <>
                    <select
                      aria-label={t('settings.team.role')}
                      value={p.role}
                      disabled={busy}
                      onChange={(e) => void handleRoleChange(p, e.target.value as StaffRole)}
                      className="h-11 rounded-sm border border-silver-300 bg-white px-sm font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
                    >
                      {INVITABLE_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {t(`roles.${r}`)}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      variant={p.is_active ? 'outline' : 'default'}
                      className="h-11"
                      disabled={busy}
                      onClick={() => void handleToggleActive(p)}
                    >
                      {p.is_active ? t('settings.team.deactivate') : t('settings.team.activate')}
                    </Button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent closeLabel={t('actions.close')}>
          <DialogHeader>
            <DialogTitle>{t('settings.team.inviteTitle')}</DialogTitle>
            <DialogDescription>{t('settings.team.inviteDesc')}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleInvite} className="flex flex-col gap-base">
            {errorMsg && (
              <p role="alert" className="rounded-sm bg-danger/10 px-md py-sm font-label text-label-md text-danger">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col gap-xs">
              <label htmlFor="inv-email" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('login.email')} *
              </label>
              <input id="inv-email" type="email" dir="ltr" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="inv-name" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.team.fullName')} *
              </label>
              <input id="inv-name" type="text" required minLength={2} className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="inv-phone" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('settings.team.phone')}
              </label>
              <input id="inv-phone" type="tel" dir="ltr" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0555 12 34 56" />
            </div>

            <div className="grid grid-cols-2 gap-sm">
              <div className="flex flex-col gap-xs">
                <label htmlFor="inv-role" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('settings.team.role')}
                </label>
                <select id="inv-role" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
                  {INVITABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t(`roles.${r}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label htmlFor="inv-lang" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('settings.team.language')}
                </label>
                <select id="inv-lang" className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
                  <option value="fr">Français</option>
                  <option value="ar">العربية</option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)} disabled={busy}>
                {t('actions.cancel')}
              </Button>
              <Button type="submit" disabled={busy}>
                <Plus className="size-4" aria-hidden="true" />
                <span>{t('settings.team.sendInvite')}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export function NotificationPrefsCard({
  userId,
  initialPrefs,
}: {
  userId: string
  initialPrefs: Record<string, string[]>
}) {
  const { t } = useTranslation('admin')
  const [prefs, setPrefs] = useState<Record<string, string[]>>(() => initialPrefs ?? {})
  const [busy, setBusy] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushEndpoint, setPushEndpoint] = useState<string | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const pushAvailability = getWebPushAvailability()

  useEffect(() => {
    void getActivePushEndpoint().then(setPushEndpoint)
  }, [])

  const toggle = async (ev: (typeof EVENTS)[number], ch: (typeof CHANNELS)[number]) => {
    const current = new Set(prefs[ev] ?? [])
    if (current.has(ch)) current.delete(ch)
    else current.add(ch)
    const next = { ...prefs, [ev]: Array.from(current) }
    setPrefs(next)
    setBusy(true)
    try {
      await updateOwnNotificationPrefs(userId, next)
      toast.success(t('settings.toasts.saved'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleEnablePush = async () => {
    setPushBusy(true)
    try {
      const res = await subscribeToWebPush(userId)
      setPushEndpoint(res.endpoint)
      toast.success(t('pwa.push.enabledToast'))
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      if (code === 'permission_denied') {
        toast.error(t('pwa.push.deniedError'))
      } else if (code === 'vapid_not_configured') {
        toast.error(t('pwa.push.vapidMissing'))
      } else {
        toast.error(t('settings.toasts.actionFailed'))
      }
    } finally {
      setPushBusy(false)
    }
  }

  const handleDisablePush = async () => {
    setPushBusy(true)
    try {
      await unsubscribeFromWebPush(userId)
      setPushEndpoint(null)
      toast.success(t('pwa.push.disabledToast'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setPushBusy(false)
    }
  }

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <Bell className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.notifications.title')}</h2>
        </div>
        {pushAvailability.supported && (
          <Badge variant={pushEndpoint ? 'available' : 'neutral'}>
            {pushEndpoint ? t('pwa.push.statusActive') : t('pwa.push.statusInactive')}
          </Badge>
        )}
      </div>

      {/* Web Push Activation Box */}
      <div className="flex flex-col gap-sm rounded-sm border border-silver-300/60 bg-graphite-100/60 p-md dark:border-navy-800 dark:bg-navy-950/60">
        {pushAvailability.reason === 'ok' ? (
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-md font-semibold text-navy-900 dark:text-white">{t('pwa.push.title')}</p>
              <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('pwa.push.readyDesc')}</p>
            </div>
            {pushEndpoint ? (
              <Button type="button" variant="outline" className="h-11" disabled={pushBusy} onClick={() => void handleDisablePush()}>
                {t('pwa.push.disableBtn')}
              </Button>
            ) : (
              <Button type="button" variant="default" className="h-11" disabled={pushBusy} onClick={() => void handleEnablePush()}>
                <BellRing className="size-4" aria-hidden="true" />
                <span>{t('pwa.push.enableBtn')}</span>
              </Button>
            )}
          </div>
        ) : pushAvailability.reason === 'ios_needs_install' ? (
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-md font-semibold text-navy-900 dark:text-white">{t('pwa.push.iosInstallTitle')}</p>
              <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('pwa.push.iosInstallDesc')}</p>
            </div>
            <Button type="button" variant="outline" className="h-11" onClick={() => setGuideOpen(true)}>
              <Smartphone className="size-4" aria-hidden="true" />
              <span>{t('pwa.install.openGuide')}</span>
            </Button>
          </div>
        ) : (
          <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('pwa.push.unsupportedDesc')}</p>
        )}
      </div>

      <div className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
        {EVENTS.map((ev) => (
          <div key={ev} className="flex flex-col gap-sm py-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
              {t(`settings.notifications.events.${ev}`)}
            </span>
            <div className="flex flex-wrap gap-sm">
              {CHANNELS.map((ch) => {
                const active = (prefs[ev] ?? []).includes(ch)
                return (
                  <label
                    key={ch}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-xs rounded-sm border border-silver-300/60 px-sm font-label text-label-sm text-navy-900 dark:border-navy-800 dark:text-white"
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-blue-600"
                      checked={active}
                      disabled={busy}
                      onChange={() => void toggle(ev, ch)}
                    />
                    <span>{t(`settings.notifications.channels.${ch}`)}</span>
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <InstallPwaGuide open={guideOpen} onDismiss={() => setGuideOpen(false)} />
    </section>
  )
}

export function TelegramAndPwaCards({
  actorId,
  actorRole,
  links,
  onLinksChanged,
}: {
  actorId: string
  actorRole: StaffRole
  links: TelegramLinkItem[]
  onLinksChanged: () => void
}) {
  const { t, i18n } = useTranslation('admin')
  const [guideOpen, setGuideOpen] = useState(false)
  const [generated, setGenerated] = useState<TelegramCodeResult | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [revokeTarget, setRevokeTarget] = useState<TelegramLinkItem | null>(null)
  const standalone = isStandaloneMode()
  const showTelegram = actorRole !== 'content'
  const ownLinked = links.some((l) => l.user_id === actorId)

  useEffect(() => {
    if (!generated) return
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [generated])

  const remainingSec = generated ? Math.max(0, Math.floor((new Date(generated.expires_at).getTime() - nowMs) / 1000)) : 0
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0')
  const secs = String(remainingSec % 60).padStart(2, '0')

  const handleGenerate = async () => {
    setBusy(true)
    try {
      const res = await generateTelegramLinkCode(actorRole, actorId)
      setNowMs(Date.now())
      setGenerated(res)
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleCopy = async () => {
    if (!generated) return
    const cmd = `/lier ${generated.code}`
    try {
      await navigator.clipboard.writeText(cmd)
      toast.success(t('settings.telegram.copiedToast'))
    } catch {
      toast.success(cmd)
    }
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return
    setBusy(true)
    try {
      await revokeTelegramLink(actorRole, actorId, revokeTarget.id)
      setRevokeTarget(null)
      onLinksChanged()
      toast.success(t('settings.telegram.revokedToast'))
    } catch {
      toast.error(t('settings.toasts.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={showTelegram ? 'grid grid-cols-1 gap-lg lg:grid-cols-2' : 'grid grid-cols-1 gap-lg'}>
      {showTelegram && (
        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <MessageCircle className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.telegram.title')}</h2>
            </div>
            <Badge variant={ownLinked ? 'available' : 'neutral'}>
              {ownLinked ? t('settings.telegram.linked') : t('settings.telegram.unlinked')}
            </Badge>
          </div>
          <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('settings.telegram.body')}</p>

          <div>
            <Button type="button" variant="default" className="h-11" disabled={busy} onClick={() => void handleGenerate()}>
              <KeyRound className="size-4" aria-hidden="true" />
              <span>{t('settings.telegram.generateBtn')}</span>
            </Button>
          </div>

          {generated && remainingSec > 0 && (
            <div className="flex flex-col gap-sm rounded-sm border border-blue-600/30 bg-blue-600/10 p-md dark:border-blue-300/30">
              <div className="flex flex-wrap items-center justify-between gap-xs">
                <span className="font-label text-label-sm text-navy-900 dark:text-white">{t('settings.telegram.codeLabel')}</span>
                <span className="font-label text-label-sm text-blue-600 tabular-nums dark:text-blue-300">
                  {t('settings.telegram.expiresIn')}{' '}
                  <bdi className="num font-semibold">
                    {mins}:{secs}
                  </bdi>
                </span>
              </div>
              <p className="font-label text-label-sm text-graphite-700 dark:text-silver-300">{t('settings.telegram.instruction')}</p>
              <div className="flex flex-wrap items-center justify-between gap-sm rounded-sm border border-silver-300 bg-white px-md py-sm dark:border-navy-800 dark:bg-navy-950">
                <code dir="ltr" className="font-price text-headline-sm tracking-wider text-navy-900 tabular-nums dark:text-white">
                  <bdi>/lier {generated.code}</bdi>
                </code>
                <Button type="button" variant="outline" size="sm" className="h-11" onClick={() => void handleCopy()}>
                  <Copy className="size-4" aria-hidden="true" />
                  <span>{t('settings.telegram.copyBtn')}</span>
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-xs border-t border-graphite-100 pt-sm dark:border-navy-800">
            <h3 className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
              {t('settings.telegram.linkedAccounts')}
            </h3>
            {links.length === 0 ? (
              <p className="font-body text-body-md text-graphite-500 dark:text-silver-300">{t('settings.telegram.emptyLinks')}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
                {links.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-sm py-sm">
                    <div className="min-w-0">
                      <p className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
                        {l.full_name || t(`roles.${l.role}`)} · {t(`roles.${l.role}`)}
                      </p>
                      <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                        {t('settings.telegram.tgIdLabel')}: <bdi className="num">{l.telegram_user_id}</bdi> ·{' '}
                        <bdi>{new Date(l.linked_at).toLocaleDateString(i18n.language === 'ar' ? 'ar-DZ' : 'fr-FR')}</bdi>
                      </p>
                    </div>
                    {(actorRole === 'owner' || l.user_id === actorId) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 text-danger hover:bg-danger/10"
                        disabled={busy}
                        onClick={() => setRevokeTarget(l)}
                      >
                        <Unlink className="size-4" aria-hidden="true" />
                        <span>{t('settings.telegram.revokeBtn')}</span>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <section className={cardClass}>
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm">
            <Smartphone className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.pwa.title')}</h2>
          </div>
          {standalone && <Badge variant="available">{t('pwa.install.installedBadge')}</Badge>}
        </div>
        <ol className="flex flex-col gap-xs ps-base font-body text-body-md text-graphite-700 list-decimal dark:text-silver-300">
          <li>{t('settings.pwa.step1')}</li>
          <li>{t('settings.pwa.step2')}</li>
          <li>{t('settings.pwa.step3')}</li>
        </ol>
        {!standalone && (
          <div>
            <Button type="button" variant="outline" className="h-11" onClick={() => setGuideOpen(true)}>
              <Smartphone className="size-4" aria-hidden="true" />
              <span>{t('pwa.install.openGuide')}</span>
            </Button>
          </div>
        )}
      </section>

      <InstallPwaGuide open={guideOpen} onDismiss={() => setGuideOpen(false)} />

      <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => (!open ? setRevokeTarget(null) : undefined)}>
        <DialogContent closeLabel={t('actions.close')}>
          <DialogHeader>
            <DialogTitle>{t('settings.telegram.revokeTitle')}</DialogTitle>
            <DialogDescription>{t('settings.telegram.revokeBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRevokeTarget(null)} disabled={busy}>
              {t('actions.cancel')}
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleConfirmRevoke()} disabled={busy}>
              {t('settings.telegram.revokeBtn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
