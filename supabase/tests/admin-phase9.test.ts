// Phase 9: send-push VAPID cryptography & 410 cleanup + push_subscriptions PGlite RLS.
import { beforeAll, describe, expect, it } from 'vitest'

import { dispatchPushNotifications, handleSendPush } from '../functions/_shared/send-push.ts'
import { base64UrlEncode, buildVapidAuthHeader, encryptWebPushPayload } from '../functions/_shared/web-push.ts'
import { asRole, createTestDb, type TestDb } from './db.ts'

async function generateTestP256Keys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey)
  return {
    publicKey: base64UrlEncode(rawPub),
    privateKey: jwk.d!,
  }
}

describe('Phase 9 — Web Push VAPID encryption & send-push edge handler', () => {
  it('builds a signed ES256 VAPID header and RFC 8291 aes128gcm encrypted payload', async () => {
    const serverKeys = await generateTestP256Keys()
    const clientKeys = await generateTestP256Keys()
    const authSecret = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)))

    const authHeader = await buildVapidAuthHeader('https://web.push.apple.com/Qxyz123', {
      publicKey: serverKeys.publicKey,
      privateKey: serverKeys.privateKey,
      subject: 'mailto:contact@allianceauto13.dz',
    })
    expect(authHeader).toMatch(/^vapid t=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+, k=[A-Za-z0-9_-]+$/)

    const encrypted = await encryptWebPushPayload(
      { p256dh: clientKeys.publicKey, auth: authSecret },
      { title: 'Nouvelle demande', body: 'Renault Clio 5', url: '/admin/demandes/1' },
    )
    // aes128gcm header = salt(16) + rs(4) + idlen(1) + ephemeral pub(65) = 86 bytes + ciphertext
    expect(encrypted.byteLength).toBeGreaterThan(86 + 16)
    expect(new DataView(encrypted.buffer, encrypted.byteOffset).getUint32(16, false)).toBe(4096)
    expect(encrypted[20]).toBe(65)
    expect(encrypted[21]).toBe(4) // uncompressed EC point marker 0x04
  })

  it('enforces auth/roles/URL validation, dispatches push, and deletes expired 410/404 subscriptions', async () => {
    const vapid = await generateTestP256Keys()
    const ua = await generateTestP256Keys()
    const auth = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)))

    const deletedIds: string[] = []
    const sentUrls: string[] = []

    const deps = {
      getUser: async (jwt: string) => (jwt === 'good' ? { id: 'u-1' } : null),
      getActorRole: async () => 'owner' as const,
      serviceRoleKey: 'srv-secret',
      vapid,
      listSubscriptions: async () => [
        { id: 'sub-live', user_id: 'u-1', endpoint: 'https://fcm.googleapis.com/fcm/send/live', keys: { p256dh: ua.publicKey, auth } },
        { id: 'sub-gone', user_id: 'u-2', endpoint: 'https://web.push.apple.com/expired', keys: { p256dh: ua.publicKey, auth } },
      ],
      deleteSubscription: async (id: string) => {
        deletedIds.push(id)
      },
      fetchImpl: async (input: string | URL | Request) => {
        const url = String(input)
        sentUrls.push(url)
        if (url.includes('expired')) return new Response(null, { status: 410 })
        return new Response(null, { status: 201 })
      },
    }

    const r401 = await handleSendPush(
      new Request('https://x/functions/v1/send-push', { method: 'POST', body: '{}' }),
      deps,
    )
    expect(r401.status).toBe(401)

    const r403 = await handleSendPush(
      new Request('https://x/functions/v1/send-push', {
        method: 'POST',
        headers: { authorization: 'Bearer good', 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Test', body: 'Body', url: '/admin' }),
      }),
      { ...deps, getActorRole: async () => 'sales' },
    )
    expect(r403.status).toBe(403)

    const r400 = await handleSendPush(
      new Request('https://x/functions/v1/send-push', {
        method: 'POST',
        headers: { authorization: 'Bearer srv-secret', 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Test', body: 'Body', url: '/public-site' }),
      }),
      deps,
    )
    expect(r400.status).toBe(400)

    const r200 = await handleSendPush(
      new Request('https://x/functions/v1/send-push', {
        method: 'POST',
        headers: { authorization: 'Bearer good', 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Lead D-000050', body: 'Test drive', url: '/admin/demandes/abc' }),
      }),
      deps,
    )
    expect(r200.status).toBe(200)
    expect(await r200.json()).toEqual({ ok: true, sent: 1, removed: 1, failed: 0 })
    expect(sentUrls).toHaveLength(2)
    expect(deletedIds).toEqual(['sub-gone'])

    const skipped = await dispatchPushNotifications(
      { title: 'T', body: 'B' },
      { ...deps, vapid: {} },
    )
    expect(skipped).toEqual({ sent: 0, removed: 0, failed: 0, skipped: 'vapid_not_configured' })
  })
})

describe('Phase 9 — push_subscriptions PGlite RLS', () => {
  let db: TestDb
  let sales1Id: string
  let sales2Id: string

  beforeAll(async () => {
    db = await createTestDb()
    sales1Id = (
      await db.query<{ id: string }>(
        `insert into auth.users (email, raw_app_meta_data) values ('push1@aa13.test', '{"role":"sales"}') returning id`,
      )
    ).rows[0].id
    sales2Id = (
      await db.query<{ id: string }>(
        `insert into auth.users (email, raw_app_meta_data) values ('push2@aa13.test', '{"role":"sales"}') returning id`,
      )
    ).rows[0].id
  })

  it('restricts push_subscriptions to own user_id only and blocks anon', async () => {
    await expect(asRole(db, 'anon', () => db.query(`select id from public.push_subscriptions`))).rejects.toThrow()

    await asRole(
      db,
      'authenticated',
      async () => {
        await db.query(
          `insert into public.push_subscriptions (user_id, endpoint, keys)
           values ($1, 'https://push.test/s1', '{"p256dh":"a","auth":"b"}'::jsonb)`,
          [sales1Id],
        )
        // Cannot insert for another user
        await expect(
          db.query(
            `insert into public.push_subscriptions (user_id, endpoint, keys)
             values ($1, 'https://push.test/s2-spoof', '{"p256dh":"a","auth":"b"}'::jsonb)`,
            [sales2Id],
          ),
        ).rejects.toThrow()
      },
      sales1Id,
    )

    const seenBySales2 = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string }>(`select id from public.push_subscriptions`)).rows,
      sales2Id,
    )
    expect(seenBySales2).toHaveLength(0)
  })
})
