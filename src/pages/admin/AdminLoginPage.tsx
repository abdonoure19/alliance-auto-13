import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Globe, Lock, Mail, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'

import logo from '@/assets/brand/logo.jpg'
import { Seo } from '@/components/shared/Seo'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { registerAdminServiceWorker } from '@/lib/pwa'
import type { StaffRole } from '@/types/database'

const passwordSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
})

const magicSchema = z.object({
  email: z.string().trim().email(),
})

type PasswordValues = z.infer<typeof passwordSchema>
type MagicValues = z.infer<typeof magicSchema>

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-600/20 dark:border-navy-800 dark:bg-navy-950 dark:text-white dark:placeholder:text-silver-300'

const DEV_ROLES: StaffRole[] = ['owner', 'admin', 'sales', 'content']

export default function AdminLoginPage() {
  const { t } = useTranslation('admin')
  const { loading, isAuthenticated, isDevSimulated, language, setLanguage, signInWithPassword, signInWithMagicLink, setDevRole } =
    useAdminAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const redirectTo = from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'

  const [mode, setMode] = useState<'password' | 'magic'>('password')
  const [serverError, setServerError] = useState<string | null>(null)
  const [magicSent, setMagicSent] = useState(false)

  // Register admin-only PWA service worker early when visiting /admin/login
  useEffect(() => {
    void registerAdminServiceWorker()
  }, [])

  // Follow system color scheme on /admin/login as well
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => document.documentElement.classList.toggle('dark', mql.matches)
    sync()
    mql.addEventListener('change', sync)
    return () => {
      mql.removeEventListener('change', sync)
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const pwForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { email: '', password: '' },
  })

  const magicForm = useForm<MagicValues>({
    resolver: zodResolver(magicSchema),
    defaultValues: { email: '' },
  })

  if (!loading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  async function onSubmitPassword(values: PasswordValues) {
    setServerError(null)
    const res = await signInWithPassword(values.email, values.password)
    if (res.error) setServerError(t(`login.errors.${res.error}`))
  }

  async function onSubmitMagic(values: MagicValues) {
    setServerError(null)
    const res = await signInWithMagicLink(values.email)
    if (res.error) {
      setServerError(t(`login.errors.${res.error}`))
      return
    }
    setMagicSent(true)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-graphite-100 px-base py-xl pt-safe pb-safe text-navy-900 dark:bg-navy-950 dark:text-white">
      <Seo title={t('login.title')} noindex />

      <div className="mx-auto flex w-full max-w-[440px] justify-end">
        <button
          type="button"
          onClick={() => void setLanguage(language === 'fr' ? 'ar' : 'fr')}
          className="inline-flex h-11 items-center gap-xs rounded-sm border border-silver-300 bg-white px-md font-label text-label-md text-navy-900 transition-colors duration-tap hover:bg-graphite-100 dark:border-navy-800 dark:bg-navy-900 dark:text-white"
        >
          <Globe className="size-4" aria-hidden="true" />
          <span>{language === 'fr' ? 'ع' : 'FR'}</span>
        </button>
      </div>

      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center gap-lg py-lg">
        <div className="flex flex-col items-center gap-sm text-center">
          <img src={logo} alt="ALLIANCE AUTO 13" className="size-16 rounded-full border border-silver-300/40 object-cover shadow-soft" />
          <div className="flex flex-col gap-xs">
            <h1 className="font-display text-headline-sm italic text-navy-900 dark:text-white">{t('appName')}</h1>
            <p className="font-label text-label-md text-graphite-500 dark:text-silver-300">{t('login.subtitle')}</p>
          </div>
        </div>

        <section className="rounded bg-white p-lg shadow-soft border border-silver-300/40 dark:border-navy-800 dark:bg-navy-900">
          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as 'password' | 'magic')
              setServerError(null)
              setMagicSent(false)
            }}
          >
            <TabsList className="w-full">
              <TabsTrigger value="password" className="h-11 px-sm">
                <Lock className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('login.tabPassword')}</span>
              </TabsTrigger>
              <TabsTrigger value="magic" className="h-11 px-sm">
                <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('login.tabMagic')}</span>
              </TabsTrigger>
            </TabsList>

            {serverError && (
              <p role="alert" className="rounded-sm border border-danger/40 bg-danger/10 px-md py-sm font-label text-label-md text-danger">
                {serverError}
              </p>
            )}

            <TabsContent value="password">
              <form onSubmit={pwForm.handleSubmit(onSubmitPassword)} className="flex flex-col gap-base" noValidate>
                <div className="flex flex-col gap-xs">
                  <label htmlFor="login-email" className="font-label text-label-md text-navy-900 dark:text-white">
                    {t('login.email')}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    dir="ltr"
                    className={inputClass}
                    placeholder="nom@allianceauto13.dz"
                    {...pwForm.register('email')}
                  />
                  {pwForm.formState.errors.email && (
                    <span className="font-label text-label-sm text-danger">{t('login.errors.email')}</span>
                  )}
                </div>

                <div className="flex flex-col gap-xs">
                  <label htmlFor="login-password" className="font-label text-label-md text-navy-900 dark:text-white">
                    {t('login.password')}
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    className={inputClass}
                    {...pwForm.register('password')}
                  />
                  {pwForm.formState.errors.password && (
                    <span className="font-label text-label-sm text-danger">{t('login.errors.password')}</span>
                  )}
                </div>

                <Button type="submit" size="default" className="h-12 w-full" disabled={pwForm.formState.isSubmitting}>
                  {t('login.submit')}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="magic">
              {magicSent ? (
                <div className="flex flex-col items-center gap-sm py-base text-center">
                  <CheckCircle2 className="size-8 text-success" aria-hidden="true" />
                  <p className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('login.magicSentTitle')}</p>
                  <p className="text-body-md text-graphite-500 dark:text-silver-300">{t('login.magicSentBody')}</p>
                </div>
              ) : (
                <form onSubmit={magicForm.handleSubmit(onSubmitMagic)} className="flex flex-col gap-base" noValidate>
                  <div className="flex flex-col gap-xs">
                    <label htmlFor="magic-email" className="font-label text-label-md text-navy-900 dark:text-white">
                      {t('login.email')}
                    </label>
                    <input
                      id="magic-email"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      className={inputClass}
                      placeholder="nom@allianceauto13.dz"
                      {...magicForm.register('email')}
                    />
                    {magicForm.formState.errors.email && (
                      <span className="font-label text-label-sm text-danger">{t('login.errors.email')}</span>
                    )}
                  </div>

                  <Button type="submit" size="default" className="h-12 w-full" disabled={magicForm.formState.isSubmitting}>
                    <Mail className="size-5" aria-hidden="true" />
                    {t('login.sendMagic')}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <p className="mt-base border-t border-graphite-100 pt-base text-center font-label text-label-sm text-graphite-500 dark:border-navy-800 dark:text-silver-300">
            {t('login.inviteOnly')}
          </p>
        </section>

        {isDevSimulated && setDevRole && (
          <section className="rounded border border-blue-600/30 bg-white p-base dark:border-blue-500/30 dark:bg-navy-900">
            <p className="mb-sm font-label text-label-sm uppercase text-blue-600 dark:text-blue-300">{t('dev.quickLogin')}</p>
            <div className="grid grid-cols-2 gap-sm">
              {DEV_ROLES.map((r) => (
                <Button key={r} type="button" variant="outline" size="sm" className="h-11 justify-start" onClick={() => setDevRole(r)}>
                  {t(`roles.${r}`)}
                </Button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
