// Runtime wiring shared by the Edge Function entry points (Deno only).
import { createClient } from '@supabase/supabase-js'

import type { LeadAlertChannel } from './alerts.ts'
import { dispatchPushNotifications } from './send-push.ts'
import type { StaffRole } from './staff.ts'
import { dispatchNewLeadTelegramAlerts } from './telegram-alerts.ts'
import { createTelegramApi } from './telegram-api.ts'
import type { StoredPushSubscription, VapidConfig } from './web-push.ts'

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

export function vapidConfig(): Partial<VapidConfig> {
  return {
    publicKey: Deno.env.get('VAPID_PUBLIC_KEY')?.trim() || undefined,
    privateKey: Deno.env.get('VAPID_PRIVATE_KEY')?.trim() || undefined,
    subject: Deno.env.get('VAPID_SUBJECT')?.trim() || 'mailto:contact@allianceauto13.dz',
  }
}

export async function queryActivePushSubscriptions(
  db: ReturnType<typeof serviceClient>,
  filter: {
    user_ids?: string[]
    roles?: StaffRole[]
    event?: 'new_lead' | 'follow_up' | 'daily_summary'
  },
): Promise<StoredPushSubscription[]> {
  let profQuery = db.from('profiles').select('id, role, notification_prefs').eq('is_active', true)
  if (filter.user_ids?.length) profQuery = profQuery.in('id', filter.user_ids)
  if (filter.roles?.length) profQuery = profQuery.in('role', filter.roles)

  const { data: profiles, error: pErr } = await profQuery
  if (pErr || !profiles?.length) return []

  const eligibleIds = profiles
    .filter((p) => {
      if (!filter.event) return true
      const prefs = (p.notification_prefs ?? {}) as Record<string, unknown>
      const channels = prefs[filter.event]
      return Array.isArray(channels) && channels.includes('push')
    })
    .map((p) => p.id as string)

  if (eligibleIds.length === 0) return []

  const { data: subs, error: sErr } = await db
    .from('push_subscriptions')
    .select('id, user_id, endpoint, keys')
    .in('user_id', eligibleIds)
  if (sErr || !subs?.length) return []

  return subs.map((s) => ({
    id: s.id as string,
    user_id: s.user_id as string,
    endpoint: s.endpoint as string,
    keys: s.keys as { p256dh: string; auth: string },
  }))
}

export function siteUrl(): string | undefined {
  const site = Deno.env.get('SITE_URL')?.trim()
  return site || undefined
}

export function telegramBotToken(): string | undefined {
  return Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim() || undefined
}

export function telegramWebhookSecret(): string | undefined {
  return Deno.env.get('TELEGRAM_WEBHOOK_SECRET')?.trim() || undefined
}

export function aiEnvConfig() {
  return {
    apiKey: Deno.env.get('AI_API_KEY')?.trim() || undefined,
    apiUrl: Deno.env.get('AI_API_URL')?.trim() || undefined,
    model: Deno.env.get('AI_MODEL')?.trim() || undefined,
  }
}

export function isAuthorizedInternalRequest(req: Request): boolean {
  const auth = req.headers.get('authorization') ?? ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  const token = m ? m[1].trim() : ''
  if (!token) return false
  const srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()
  const cron = Deno.env.get('CRON_SECRET')?.trim()
  return Boolean((srv && token === srv) || (cron && token === cron))
}

/** Extension points: web push (Phase 9) and Telegram (Phase 10). Disabled until configured. */
export function leadAlertChannels(db?: ReturnType<typeof serviceClient>): LeadAlertChannel[] {
  const vapid = vapidConfig()
  const botToken = telegramBotToken()
  return [
    {
      name: 'push',
      enabled: () => Boolean(db && vapid.publicKey && vapid.privateKey),
      send: async (alert) => {
        if (!db) return
        const refPart = alert.vehicleReference ? ` · ${alert.vehicleReference}` : ''
        await dispatchPushNotifications(
          {
            title: `Nouvelle demande (${alert.reference})`,
            body: `${alert.type} via ${alert.source}${refPart}`,
            url: `/admin/demandes/${alert.leadId}`,
            tag: `lead-${alert.leadId}`,
            roles: ['owner', 'admin', 'sales'],
            event: 'new_lead',
          },
          {
            vapid,
            listSubscriptions: (f) => queryActivePushSubscriptions(db, f),
            deleteSubscription: async (id) => {
              await db.from('push_subscriptions').delete().eq('id', id)
            },
          },
        )
      },
    },
    {
      name: 'telegram',
      enabled: () => Boolean(db && botToken),
      send: async (alert) => {
        if (!db || !botToken) return
        await dispatchNewLeadTelegramAlerts(db, createTelegramApi(botToken), alert, siteUrl())
      },
    },
  ]
}

export function waitUntil(p: Promise<unknown>) {
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(p)
}
