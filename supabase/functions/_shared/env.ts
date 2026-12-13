// Runtime wiring shared by the Edge Function entry points (Deno only).
import { createClient } from '@supabase/supabase-js'

import type { LeadAlertChannel } from './alerts.ts'

export function serviceClient() {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) throw new Error('missing_supabase_env')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export function rpcWith(db: ReturnType<typeof serviceClient>) {
  return async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    const { data, error } = await db.rpc(fn, args)
    if (error) throw new Error(`rpc_${fn}:${error.code ?? 'error'}`)
    return data as T
  }
}

/** Salt for rate-limit hashes: RATE_LIMIT_SALT secret (falls back to the service role key). */
export function hashSecret(): string {
  return Deno.env.get('RATE_LIMIT_SALT') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
}

export function allowedOrigins(): string[] {
  return (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function siteHost(): string | undefined {
  const site = Deno.env.get('SITE_URL')
  try {
    return site ? new URL(site).hostname : undefined
  } catch {
    return undefined
  }
}

/** Extension points: web push (Phase 9) and Telegram (Phase 10). Disabled until configured. */
export function leadAlertChannels(): LeadAlertChannel[] {
  return [
    {
      name: 'push',
      enabled: () => false, // Phase 9: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY + push_subscriptions
      send: async () => {},
    },
    {
      name: 'telegram',
      enabled: () => false, // Phase 10: TELEGRAM_BOT_TOKEN + telegram-notify
      send: async () => {},
    },
  ]
}

export function waitUntil(p: Promise<unknown>) {
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(p)
}
