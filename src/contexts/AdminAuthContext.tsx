import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { applyLanguage } from '@/i18n'
import { can, type AdminCapability } from '@/lib/admin/permissions'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Lang, ProfileRow, StaffRole } from '@/types/database'

interface AdminUser {
  id: string
  email: string
}

export interface AdminAuthContextValue {
  loading: boolean
  isAuthenticated: boolean
  isDevSimulated: boolean
  user: AdminUser | null
  profile: ProfileRow | null
  role: StaffRole | null
  language: Lang
  can: (cap: AdminCapability) => boolean
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  signInWithMagicLink: (email: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  setLanguage: (lang: Lang) => Promise<void>
  setDevRole?: (role: StaffRole) => void
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const devSimulated = import.meta.env.DEV && !isSupabaseConfigured

  const [loading, setLoading] = useState(() => devSimulated || Boolean(supabase))
  const [user, setUser] = useState<AdminUser | null>(null)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [devRoleState, setDevRoleState] = useState<StaffRole>('owner')
  const [devLangState, setDevLangState] = useState<Lang>('fr')

  // Load Supabase session OR dev simulated session
  useEffect(() => {
    let active = true

    if (devSimulated) {
      void import('@/lib/admin/devAuth').then(async (dev) => {
        if (!active) return
        const signedIn = dev.isDevSignedIn()
        const r = dev.getDevRole()
        const lang = dev.getDevAdminLang()
        setDevRoleState(r)
        setDevLangState(lang)
        await applyLanguage(lang)
        if (!active) return
        if (signedIn) {
          setUser({ id: dev.buildDevProfile(r, lang).id, email: `${r}@alliance-auto-13.local` })
          setProfile(dev.buildDevProfile(r, lang))
        } else {
          setUser(null)
          setProfile(null)
        }
        setLoading(false)
      })
      return () => {
        active = false
      }
    }

    if (!supabase) return

    const client = supabase

    async function loadProfile(userId: string, email: string) {
      const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle()
      if (!active) return
      if (error || !data) {
        setUser({ id: userId, email })
        setProfile(null)
        setLoading(false)
        return
      }
      setUser({ id: userId, email })
      setProfile(data)
      await applyLanguage(data.language === 'ar' ? 'ar' : 'fr')
      if (active) setLoading(false)
    }

    void client.auth.getSession().then(({ data }) => {
      if (!active) return
      const session = data.session
      if (session?.user) {
        void loadProfile(session.user.id, session.user.email ?? '')
      } else {
        setUser(null)
        setProfile(null)
        setLoading(false)
      }
    })

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      if (session?.user) {
        void loadProfile(session.user.id, session.user.email ?? '')
      } else {
        setUser(null)
        setProfile(null)
        setLoading(false)
      }
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [devSimulated])

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (devSimulated) {
        const dev = await import('@/lib/admin/devAuth')
        dev.setDevSignedIn(true)
        const r = dev.getDevRole()
        const lang = dev.getDevAdminLang()
        const p = dev.buildDevProfile(r, lang)
        setDevRoleState(r)
        setUser({ id: p.id, email: email.trim() || `${r}@alliance-auto-13.local` })
        setProfile(p)
        return { error: null }
      }
      if (!supabase) return { error: 'unavailable' }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      return { error: error ? 'invalidCredentials' : null }
    },
    [devSimulated],
  )

  const signInWithMagicLink = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      if (devSimulated) {
        return { error: null }
      }
      if (!supabase) return { error: 'unavailable' }
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      })
      return { error: error ? 'magicLinkFailed' : null }
    },
    [devSimulated],
  )

  const signOut = useCallback(async () => {
    if (devSimulated) {
      const dev = await import('@/lib/admin/devAuth')
      dev.setDevSignedIn(false)
      setUser(null)
      setProfile(null)
      return
    }
    if (!supabase) return
    await supabase.auth.signOut()
  }, [devSimulated])

  const setLanguage = useCallback(
    async (lang: Lang) => {
      await applyLanguage(lang)
      if (devSimulated) {
        const dev = await import('@/lib/admin/devAuth')
        dev.setDevAdminLang(lang)
        setDevLangState(lang)
        setProfile((prev) => (prev ? { ...prev, language: lang } : prev))
        return
      }
      if (supabase && user) {
        setProfile((prev) => (prev ? { ...prev, language: lang } : prev))
        await supabase.from('profiles').update({ language: lang }).eq('id', user.id)
      }
    },
    [devSimulated, user],
  )

  const setDevRole = useCallback(
    (nextRole: StaffRole) => {
      if (!devSimulated) return
      void import('@/lib/admin/devAuth').then((dev) => {
        dev.setDevSignedIn(true)
        dev.setDevRoleStorage(nextRole)
        const p = dev.buildDevProfile(nextRole, devLangState)
        setDevRoleState(nextRole)
        setUser({ id: p.id, email: `${nextRole}@alliance-auto-13.local` })
        setProfile(p)
      })
    },
    [devLangState, devSimulated],
  )

  const role: StaffRole | null = profile?.is_active ? profile.role : null
  const language: Lang = profile?.language === 'ar' ? 'ar' : devSimulated ? devLangState : 'fr'

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      loading,
      isAuthenticated: Boolean(user),
      isDevSimulated: devSimulated,
      user,
      profile,
      role,
      language,
      can: (cap) => can(role, cap),
      signInWithPassword,
      signInWithMagicLink,
      signOut,
      setLanguage,
      ...(devSimulated ? { setDevRole } : {}),
    }),
    [loading, user, devSimulated, profile, role, language, signInWithPassword, signInWithMagicLink, signOut, setLanguage, setDevRole],
  )

  // Keep devRoleState referenced cleanly when devSimulated
  void devRoleState

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

/* oxlint-disable-next-line react/only-export-components */
export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  return ctx
}
