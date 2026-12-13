import { Bell, MessageCircle, Plus, ShieldCheck, Smartphone, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { inviteStaffMember, updateOwnNotificationPrefs, updateStaffMemberRole } from '@/lib/adminSettings'
import { normalizeDzPhone } from '@/lib/phone'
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
                      className="h-11 rounded-sm border border-silver-300 bg-white px-sm font-label text-label-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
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

  const toggle = async (ev: (typeof EVENTS)[number], ch: (typeof CHANNELS)[number]) => {
    if (ch === 'push') return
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

  return (
    <section className={cardClass}>
      <div className="flex items-center gap-sm">
        <Bell className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.notifications.title')}</h2>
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
                const isPush = ch === 'push'
                return (
                  <label
                    key={ch}
                    className={`inline-flex min-h-11 items-center gap-xs rounded-sm border px-sm font-label text-label-sm ${
                      isPush
                        ? 'cursor-not-allowed border-silver-300/40 text-graphite-500 opacity-70 dark:border-navy-800 dark:text-silver-300'
                        : 'border-silver-300/60 text-navy-900 dark:border-navy-800 dark:text-white'
                    }`}
                    title={isPush ? t('settings.notifications.pushNote') : undefined}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-blue-600"
                      checked={active}
                      disabled={busy || isPush}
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
      <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('settings.notifications.pushNote')}</p>
    </section>
  )
}

export function TelegramAndPwaCards({ telegramLinked }: { telegramLinked: boolean }) {
  const { t } = useTranslation('admin')
  return (
    <div className="grid grid-cols-1 gap-lg lg:grid-cols-2">
      <section className={cardClass}>
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm">
            <MessageCircle className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.telegram.title')}</h2>
          </div>
          <Badge variant={telegramLinked ? 'available' : 'neutral'}>
            {telegramLinked ? t('settings.telegram.linked') : t('settings.telegram.unlinked')}
          </Badge>
        </div>
        <p className="font-body text-body-md text-graphite-700 dark:text-silver-300">{t('settings.telegram.body')}</p>
        <div>
          <Button type="button" variant="outline" className="h-11" disabled>
            {t('settings.telegram.generateBtn')}
          </Button>
        </div>
      </section>

      <section className={cardClass}>
        <div className="flex items-center gap-sm">
          <Smartphone className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('settings.pwa.title')}</h2>
        </div>
        <ol className="flex flex-col gap-xs ps-base font-body text-body-md text-graphite-700 list-decimal dark:text-silver-300">
          <li>{t('settings.pwa.step1')}</li>
          <li>{t('settings.pwa.step2')}</li>
          <li>{t('settings.pwa.step3')}</li>
        </ol>
      </section>
    </div>
  )
}
