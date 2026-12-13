// Criterion 10: Telegram secret check, unlinked/revoked isolation, /lier 6-digit hash/expiry/reuse,
// role-scoped AI tools ("Combien de voitures disponibles ?"), 5-min pending_actions Confirm/Cancel + activity_logs,
// and sales read-only / lead scoping.
import { beforeAll, describe, expect, it } from 'vitest'

import { isShowroomOpenNow } from '../functions/_shared/telegram-alerts.ts'
import { formatDateDdMm, formatDzdBot, type TelegramApiClient } from '../functions/_shared/telegram-api.ts'
import { executeTelegramTool, getToolDefinitions, type TelegramActor, type TelegramBotDb } from '../functions/_shared/telegram-tools.ts'
import { handleTelegramWebhook, type TelegramWebhookDeps } from '../functions/_shared/telegram-webhook.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let sales1Id: string
let sales2Id: string
let contentId: string
let leadKarimId: string
let leadSales2Id: string

function createPgliteBotDb(testDb: TestDb): TelegramBotDb {
  return {
    async countVehicles(filters) {
      const clauses: string[] = [`v.status <> 'archived'`]
      const params: unknown[] = []
      if (filters.status) {
        clauses.length = 0
        params.push(filters.status)
        clauses.push(`v.status = $${params.length}`)
      }
      if (filters.condition) {
        params.push(filters.condition)
        clauses.push(`v.condition = $${params.length}`)
      }
      const res = await testDb.query<{ c: string }>(
        `select count(*)::text as c from public.vehicles v where ${clauses.join(' and ')}`,
        params,
      )
      return Number(res.rows[0]?.c ?? 0)
    },
    async searchVehicles(filters) {
      const res = await testDb.query<Record<string, unknown>>(
        `select v.id, v.reference, b.name as brand_name, m.name as model_name, v.year, v.condition, v.status, v.price_dzd, v.price_type, v.mileage_km
         from public.vehicles v
         join public.brands b on b.id = v.brand_id
         left join public.models m on m.id = v.model_id
         where v.status <> 'archived'
         order by v.created_at desc limit 20`,
      )
      let rows = res.rows.map((r) => ({
        id: String(r.id),
        reference: String(r.reference),
        brand_name: String(r.brand_name),
        model_name: r.model_name ? String(r.model_name) : null,
        year: typeof r.year === 'number' ? r.year : null,
        condition: typeof r.condition === 'string' ? r.condition : null,
        status: String(r.status),
        price_dzd: r.price_dzd != null ? Number(r.price_dzd) : null,
        price_type: r.price_type ? String(r.price_type) : null,
        mileage_km: r.mileage_km != null ? Number(r.mileage_km) : null,
      }))
      if (filters.status) rows = rows.filter((r) => r.status === filters.status)
      if (filters.query) {
        const q = filters.query.toLowerCase()
        rows = rows.filter((r) => `${r.reference} ${r.brand_name} ${r.model_name ?? ''}`.toLowerCase().includes(q))
      }
      return rows.slice(0, filters.limit ?? 5)
    },
    async topVehicles() {
      return []
    },
    async leadStats(actor, startIso) {
      const salesFilter = actor.role === 'sales' ? `and (l.assigned_to = '${actor.userId}' or l.assigned_to is null)` : ''
      const rows = (
        await testDb.query<{ status: string; source: string; follow_up_at: string | null; final_price_dzd: string | null }>(
          `select l.status, l.source, l.follow_up_at, l.final_price_dzd::text from public.leads l where l.created_at >= $1 ${salesFilter}`,
          [startIso],
        )
      ).rows
      return {
        total: rows.length,
        by_status: {},
        by_source: {},
        uncontacted: rows.filter((r) => r.status === 'new').length,
        follow_up_due: 0,
        declared_sales_dzd: rows
          .filter((r) => r.status === 'converted' && r.final_price_dzd)
          .reduce((a, b) => a + Number(b.final_price_dzd), 0),
      }
    },
    async searchLeads(actor, filters) {
      const salesFilter = actor.role === 'sales' ? `and (l.assigned_to = '${actor.userId}' or l.assigned_to is null)` : ''
      const rows = (
        await testDb.query<{
          id: string
          reference: string
          customer_name: string | null
          customer_phone: string | null
          vehicle_id: string | null
          type: string
          source: string
          status: string
          lost_reason: string | null
          assigned_to: string | null
          follow_up_at: string | null
          final_price_dzd: string | null
          created_at: string
        }>(
          `select l.id, l.reference, c.full_name as customer_name, c.phone as customer_phone, l.vehicle_id,
                  l.type, l.source, l.status, l.lost_reason, l.assigned_to, l.follow_up_at, l.final_price_dzd::text, l.created_at
           from public.leads l
           left join public.customers c on c.id = l.customer_id
           where l.status not in ('converted', 'lost') ${salesFilter}
           order by l.created_at desc limit 20`,
        )
      ).rows
      let mapped = rows.map((r) => ({
        ...r,
        vehicle_label: null,
        vehicle_reference: null,
        final_price_dzd: r.final_price_dzd ? Number(r.final_price_dzd) : null,
      }))
      if (filters.query) {
        const q = filters.query.toLowerCase()
        mapped = mapped.filter((l) => `${l.reference} ${l.customer_name ?? ''} ${l.customer_phone ?? ''}`.toLowerCase().includes(q))
      }
      return mapped.slice(0, filters.limit ?? 5)
    },
    async getLead(actor, idOrRef) {
      const list = await this.searchLeads(actor, { limit: 20 })
      return list.find((l) => l.id === idOrRef || l.reference === idOrRef.toUpperCase()) ?? null
    },
    async createPendingAction(actor, action, params) {
      const res = await testDb.query<{ id: string }>(
        `insert into public.telegram_pending_actions (user_id, chat_id, action, params)
         values ($1, $2, $3, $4::jsonb) returning id`,
        [actor.userId, actor.chatId, action, JSON.stringify(params)],
      )
      return res.rows[0].id
    },
  }
}

function makeDeps(sent: { method: string; text: string; markup?: unknown }[]): TelegramWebhookDeps {
  return {
    webhookSecret: 'tg-secret-test',
    api: {
      sendMessage: async (_chatId, text, markup) => {
        sent.push({ method: 'sendMessage', text, markup })
      },
      editMessageText: async (_chatId, _msgId, text, markup) => {
        sent.push({ method: 'editMessageText', text, markup })
      },
      answerCallbackQuery: async (_id, text) => {
        if (text) sent.push({ method: 'answerCallbackQuery', text })
      },
    } satisfies TelegramApiClient,
    db: createPgliteBotDb(db),
    ai: { apiKey: undefined },
    findLinkedActor: async (tgUid) => {
      const res = await db.query<{
        user_id: string
        chat_id: string
        role: string
        language: string
        full_name: string | null
        is_active: boolean
      }>(
        `select l.user_id, l.chat_id::text, p.role, p.language, p.full_name, p.is_active
         from public.telegram_links l
         join public.profiles p on p.id = l.user_id
         where l.telegram_user_id = $1 and l.revoked_at is null
         limit 1`,
        [tgUid],
      )
      const r = res.rows[0]
      if (!r || !r.is_active || (r.role !== 'owner' && r.role !== 'admin' && r.role !== 'sales')) return null
      return {
        userId: r.user_id,
        telegramUserId: tgUid,
        chatId: Number(r.chat_id),
        role: r.role,
        language: r.language === 'ar' ? 'ar' : 'fr',
        fullName: r.full_name,
      }
    },
    linkByCode: async (codeHash, tgUid, chatId) =>
      serviceRpc(db)<{ ok: boolean; user_id?: string; role?: 'owner' | 'admin' | 'sales'; language?: 'fr' | 'ar'; reason?: string }>(
        'telegram_link_by_code',
        { p_code_hash: codeHash, p_telegram_user_id: tgUid, p_chat_id: chatId },
      ),
    setLanguage: async (userId, lang) => {
      await db.query(`update public.profiles set language = $1 where id = $2`, [lang, userId])
    },
    executePendingAction: async (actionId, tgUid) =>
      serviceRpc(db)<{ ok: boolean; action?: string; reference?: string | null; reason?: string; language?: 'fr' | 'ar' }>(
        'telegram_execute_pending_action',
        { p_action_id: actionId, p_telegram_user_id: tgUid },
      ),
    cancelPendingAction: async (actionId, userId) => {
      const res = await db.query(
        `update public.telegram_pending_actions set consumed_at = now() where id = $1 and user_id = $2 and consumed_at is null`,
        [actionId, userId],
      )
      return (res.affectedRows ?? 0) > 0
    },
  }
}

beforeAll(async () => {
  db = await createTestDb()
  ownerId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('o10@aa13.test', '{"role":"owner"}') returning id`,
    )
  ).rows[0].id
  sales1Id = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('s10a@aa13.test', '{"role":"sales"}') returning id`,
    )
  ).rows[0].id
  sales2Id = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('s10b@aa13.test', '{"role":"sales"}') returning id`,
    )
  ).rows[0].id
  contentId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('c10@aa13.test', '{"role":"content"}') returning id`,
    )
  ).rows[0].id

  const rpc = serviceRpc(db)
  const vAvail = (await db.query<{ id: string }>(`select id from public.vehicles where status = 'available' limit 1`)).rows[0].id

  leadKarimId = (
    await rpc<{ lead_id: string }>('submit_lead', {
      p: { type: 'info', vehicle_id: vAvail, full_name: 'Karim Mansour', phone: '+213555889900', source: 'tiktok' },
    })
  ).lead_id
  leadSales2Id = (
    await rpc<{ lead_id: string }>('submit_lead', {
      p: { type: 'info', vehicle_id: vAvail, full_name: 'Autre Client', phone: '+213555889911', source: 'direct' },
    })
  ).lead_id
  await db.query(`update public.leads set assigned_to = $1 where id = $2`, [sales2Id, leadSales2Id])
})

describe('Criterion 10 — Webhook security, linking flow & revocation', () => {
  it('rejects requests without valid X-Telegram-Bot-Api-Secret-Token with 401', async () => {
    const sent: { method: string; text: string }[] = []
    const deps = makeDeps(sent)

    const rNoHdr = await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', { method: 'POST', body: '{}' }),
      deps,
    )
    expect(rNoHdr.status).toBe(401)

    const rBadHdr = await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'wrong' },
        body: '{}',
      }),
      deps,
    )
    expect(rBadHdr.status).toBe(401)
    expect(sent).toHaveLength(0)
  })

  it('returns only neutral message to unlinked accounts and blocks content from generating codes', async () => {
    const sent: { method: string; text: string }[] = []
    const deps = makeDeps(sent)

    const r = await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: { message_id: 1, from: { id: 999999 }, chat: { id: 999999, type: 'private' }, text: '/stats' },
        }),
      }),
      deps,
    )
    expect(r.status).toBe(200)
    expect(sent).toHaveLength(1)
    expect(sent[0].text).toContain("n'est pas autorisé")

    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_generate_telegram_code()`), contentId),
    ).rejects.toThrow(/forbidden/)
  })

  it('links via hashed 6-digit /lier code, rejects reuse & expiration, and cuts access on revoke', async () => {
    const sent: { method: string; text: string }[] = []
    const deps = makeDeps(sent)

    // Owner generates 6-digit code
    const gen = await asRole(
      db,
      'authenticated',
      async () =>
        (await db.query<{ c: { code: string; expires_at: string } }>(`select public.admin_generate_telegram_code() as c`))
          .rows[0].c,
      ownerId,
    )
    expect(gen.code).toMatch(/^\d{6}$/)

    // Wrong code fails
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: { message_id: 2, from: { id: 100100 }, chat: { id: 100100, type: 'private' }, text: '/lier 000000' },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toMatch(/invalide|expiré/i)

    // Valid code links account
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            message_id: 3,
            from: { id: 100100 },
            chat: { id: 100100, type: 'private' },
            text: `/lier ${gen.code}`,
          },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toContain('Compte lié avec succès (owner)')

    // Reusing same code fails
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            message_id: 4,
            from: { id: 100200 },
            chat: { id: 100200, type: 'private' },
            text: `/lier ${gen.code}`,
          },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toMatch(/invalide|expiré/i)

    // Expired code (> 10 min) fails
    const genExp = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ c: { code: string } }>(`select public.admin_generate_telegram_code() as c`)).rows[0].c,
      sales1Id,
    )
    await db.query(`update public.telegram_link_codes set expires_at = now() - interval '1 minute' where user_id = $1`, [sales1Id])
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            message_id: 5,
            from: { id: 200200 },
            chat: { id: 200200, type: 'private' },
            text: `/lier ${genExp.code}`,
          },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toMatch(/invalide|expiré/i)
  })
})

describe('Criterion 10 — AI tools, 5-min pending actions confirmation, and sales scoping', () => {
  it('answers "Combien de voitures disponibles ?" with exact DB count via AI tool call', async () => {
    const sent: { method: string; text: string }[] = []
    let aiRound = 0
    const expectedAvail = (await db.query<{ c: string }>(`select count(*)::text as c from public.vehicles where status = 'available'`))
      .rows[0].c

    const deps = makeDeps(sent)
    deps.ai = {
      apiKey: 'fake-ai-key',
      fetchImpl: async (_url, init) => {
        aiRound++
        if (aiRound === 1) {
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: 'assistant',
                    content: null,
                    tool_calls: [
                      {
                        id: 'tc-1',
                        type: 'function',
                        function: { name: 'count_vehicles', arguments: JSON.stringify({ status: 'available' }) },
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          )
        }
        const body = JSON.parse(String(init?.body)) as { messages: { role: string; content: string }[] }
        const toolMsg = body.messages.find((m) => m.role === 'tool')
        const count = JSON.parse(toolMsg!.content).count
        return new Response(
          JSON.stringify({
            choices: [{ message: { role: 'assistant', content: `${count} véhicules disponibles actuellement.` } }],
          }),
          { status: 200 },
        )
      },
    }

    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            message_id: 10,
            from: { id: 100100 },
            chat: { id: 100100, type: 'private' },
            text: 'Combien de voitures disponibles ?',
          },
        }),
      }),
      deps,
    )

    expect(sent.at(-1)?.text).toBe(`${expectedAvail} véhicules disponibles actuellement.`)
  })

  it('requires inline confirmation for "Ajoute une note à la demande de Karim : rappeler samedi", logs telegram channel, and blocks expired actions', async () => {
    const sent: { method: string; text: string; markup?: { inline_keyboard?: { callback_data?: string }[][] } }[] = []
    const deps = makeDeps(sent)
    deps.ai = {
      apiKey: 'fake-ai-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: null,
                  tool_calls: [
                    {
                      id: 'tc-note',
                      type: 'function',
                      function: {
                        name: 'add_lead_note',
                        arguments: JSON.stringify({ lead_id: 'Karim', body: 'rappeler samedi' }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
    }

    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            message_id: 11,
            from: { id: 100100 },
            chat: { id: 100100, type: 'private' },
            text: 'Ajoute une note à la demande de Karim : rappeler samedi',
          },
        }),
      }),
      deps,
    )

    // Before clicking Confirmer: 0 notes in DB, confirmation buttons shown
    const notesBefore = (await db.query<{ c: string }>(`select count(*)::text as c from public.lead_notes where lead_id = $1`, [leadKarimId]))
      .rows[0].c
    expect(Number(notesBefore)).toBe(0)

    const confirmData = sent.at(-1)?.markup?.inline_keyboard?.[0]?.[0]?.callback_data
    expect(confirmData).toMatch(/^confirm:[0-9a-f-]+$/)

    // Click Confirmer -> executes note + activity_logs with actor_channel = 'telegram'
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          callback_query: {
            id: 'cb-1',
            from: { id: 100100 },
            data: confirmData,
            message: { message_id: 12, chat: { id: 100100, type: 'private' } },
          },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toContain('Action confirmée')

    const notesAfter = (
      await db.query<{ body: string; via: string }>(`select body, via from public.lead_notes where lead_id = $1`, [leadKarimId])
    ).rows
    expect(notesAfter).toEqual([{ body: 'rappeler samedi', via: 'telegram' }])

    const logs = (
      await db.query<{ actor_channel: string; entity: string }>(
        `select actor_channel, entity from public.activity_logs where actor_channel = 'telegram' and entity = 'lead_notes'`,
      )
    ).rows
    expect(logs.length).toBeGreaterThanOrEqual(1)

    // Expired pending action (> 5 min) cannot be confirmed
    const expPending = (
      await db.query<{ id: string }>(
        `insert into public.telegram_pending_actions (user_id, chat_id, action, params, expires_at)
         values ($1, 100100, 'add_lead_note', $2::jsonb, now() - interval '6 minutes')
         returning id`,
        [ownerId, JSON.stringify({ lead_id: leadKarimId, body: 'trop tard' })],
      )
    ).rows[0].id

    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          callback_query: {
            id: 'cb-exp',
            from: { id: 100100 },
            data: `confirm:${expPending}`,
            message: { message_id: 13, chat: { id: 100100, type: 'private' } },
          },
        }),
      }),
      deps,
    )
    expect(sent.at(-1)?.text).toContain('expirée')
    const lateNote = (
      await db.query<{ c: string }>(`select count(*)::text as c from public.lead_notes where body = 'trop tard'`)
    ).rows[0].c
    expect(Number(lateNote)).toBe(0)
  })

  it('keeps sales read-only and isolated from other sales leads, and cuts access immediately after revoke', async () => {
    const botDb = createPgliteBotDb(db)
    const salesActor: TelegramActor = {
      userId: sales1Id,
      telegramUserId: 300300,
      chatId: 300300,
      role: 'sales',
      language: 'fr',
      fullName: 'Sales One',
    }

    // Sales tool schema omits write tools
    const toolNames = getToolDefinitions('sales').map((t) => t.function.name)
    expect(toolNames).not.toContain('add_lead_note')
    expect(toolNames).not.toContain('update_lead_status')
    expect(toolNames).not.toContain('set_follow_up')
    expect(toolNames).not.toContain('update_vehicle_status')

    // Even direct write call is rejected for sales
    const denied = await executeTelegramTool('add_lead_note', { lead_id: leadKarimId, body: 'nope' }, salesActor, botDb)
    expect(denied).toEqual({ error: 'forbidden_sales_write' })

    // Sales cannot read sales2's lead
    const visibleLeads = await botDb.searchLeads(salesActor, { limit: 20 })
    expect(visibleLeads.some((l) => l.id === leadSales2Id)).toBe(false)
    expect(visibleLeads.some((l) => l.id === leadKarimId)).toBe(true)

    // Revoking owner's Telegram link immediately denies subsequent webhook commands
    const links = await asRole(
      db,
      'authenticated',
      async () =>
        (await db.query<{ rows: { id: string }[] }>(`select public.admin_list_telegram_links() as rows`)).rows[0].rows,
      ownerId,
    )
    expect(links.length).toBeGreaterThanOrEqual(1)

    await asRole(db, 'authenticated', () => db.query(`select public.admin_revoke_telegram_link($1)`, [links[0].id]), ownerId)

    const sent: { method: string; text: string }[] = []
    await handleTelegramWebhook(
      new Request('https://x/functions/v1/telegram-webhook', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': 'tg-secret-test', 'content-type': 'application/json' },
        body: JSON.stringify({
          message: { message_id: 20, from: { id: 100100 }, chat: { id: 100100, type: 'private' }, text: '/stats' },
        }),
      }),
      makeDeps(sent),
    )
    expect(sent[0].text).toContain("n'est pas autorisé")
  })

  it('formats DA+millions, dd/mm dates, and checks showroom hours in Africa/Algiers', () => {
    expect(formatDzdBot(7_850_000, 'fixed', 'fr')).toBe('7 850 000 DA (785 millions)')
    expect(formatDzdBot(7_850_000, 'fixed', 'ar')).toBe('7 850 000 دج (785 مليون)')
    expect(formatDateDdMm('2026-12-13T15:30:00Z')).toBe('13/12')

    const hours = { '0': [{ open: '09:00', close: '18:00' }] } // Sunday (2026-12-13 is Sunday)
    expect(isShowroomOpenNow(hours, new Date('2026-12-13T10:00:00+01:00'))).toBe(true)
    expect(isShowroomOpenNow(hours, new Date('2026-12-13T21:00:00+01:00'))).toBe(false)
  })
})
