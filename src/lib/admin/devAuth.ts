// DEV ONLY — loaded through `import.meta.env.DEV && !isSupabaseConfigured`,
// so it is strictly excluded from production builds (`dist/`).
import type { Lang, ProfileRow, StaffRole } from '@/types/database'

const ROLE_KEY = 'aa13:dev-role'
const AUTH_KEY = 'aa13:dev-auth'
const LANG_KEY = 'aa13:dev-admin-lang'

const DEV_NAMES: Record<StaffRole, string> = {
  owner: 'Younes B.',
  admin: 'Nadia M.',
  sales: 'Karim S.',
  content: 'Lina K.',
}

export function isDevSignedIn(): boolean {
  try {
    return window.sessionStorage.getItem(AUTH_KEY) !== '0'
  } catch {
    return true
  }
}

export function setDevSignedIn(signedIn: boolean) {
  try {
    window.sessionStorage.setItem(AUTH_KEY, signedIn ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export function getDevRole(): StaffRole {
  try {
    const v = window.sessionStorage.getItem(ROLE_KEY)
    if (v === 'owner' || v === 'admin' || v === 'sales' || v === 'content') return v
  } catch {
    /* ignore */
  }
  return 'owner'
}

export function setDevRoleStorage(role: StaffRole) {
  try {
    window.sessionStorage.setItem(ROLE_KEY, role)
  } catch {
    /* ignore */
  }
}

export function getDevAdminLang(): Lang {
  try {
    return window.sessionStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'fr'
  } catch {
    return 'fr'
  }
}

export function setDevAdminLang(lang: Lang) {
  try {
    window.sessionStorage.setItem(LANG_KEY, lang)
  } catch {
    /* ignore */
  }
}

export function buildDevProfile(role: StaffRole, language: Lang): ProfileRow {
  const now = new Date().toISOString()
  return {
    id: `00000000-0000-4000-8000-00000000000${role === 'owner' ? '1' : role === 'admin' ? '2' : role === 'sales' ? '3' : '4'}`,
    full_name: DEV_NAMES[role],
    phone: null,
    role,
    language,
    is_active: true,
    notification_prefs: { new_lead: ['in_app', 'telegram'], follow_up: ['in_app', 'telegram'], daily_summary: ['telegram'] },
    created_at: now,
    updated_at: now,
  }
}
