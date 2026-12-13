// Criterion 8: direct SQL/RLS & Edge Function tests proving role boundaries
// across owner, admin, sales and content on PGlite.
import { beforeAll, describe, expect, it } from 'vitest'

import { handleInviteUser, handleSetRole, type StaffDeps } from '../functions/_shared/staff.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let deps: StaffDeps
const users: Record<string, string> = {}
let vehicleId: string
let leadSales1Id: string
let leadSales2Id: string
let leadUnassignedId: string
let customer2Id: string

function post(fn: string, body: unknown, token?: string) {
  return new Request(`https://x.supabase.co/functions/v1/${fn}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
}

beforeAll(async () => {
  db = await createTestDb()
  for (const [key, role] of [
    ['owner', 'owner'],
    ['admin', 'admin'],
    ['sales1', 'sales'],
    ['sales2', 'sales'],
    ['content', 'content'],
  ] as const) {
    const r = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data, raw_user_meta_data)
       values ($1, $2, $3) returning id`,
      [`${key}@aa13.test`, JSON.stringify({ role }), JSON.stringify({ full_name: key.toUpperCase() })],
    )
    users[key] = r.rows[0].id
  }

  vehicleId = (await db.query<{ id: string }>(`select id from public.vehicles where status = 'available' limit 1`)).rows[0].id

  const c1 = (await db.query<{ id: string }>(`insert into public.customers (full_name, phone) values ('Client 1', '+213555000101') returning id`)).rows[0].id
  const c2 = (await db.query<{ id: string }>(`insert into public.customers (full_name, phone) values ('Client 2', '+213555000102') returning id`)).rows[0].id
  customer2Id = c2

  leadSales1Id = (
    await db.query<{ id: string }>(
      `insert into public.leads (customer_id, vehicle_id, type, assigned_to) values ($1, $2, 'info', $3) returning id`,
      [c1, vehicleId, users.sales1],
    )
  ).rows[0].id
  leadSales2Id = (
    await db.query<{ id: string }>(
      `insert into public.leads (customer_id, vehicle_id, type, assigned_to) values ($1, $2, 'info', $3) returning id`,
      [c2, vehicleId, users.sales2],
    )
  ).rows[0].id
  leadUnassignedId = (
    await db.query<{ id: string }>(
      `insert into public.leads (customer_id, vehicle_id, type, assigned_to) values ($1, $2, 'info', null) returning id`,
      [c1, vehicleId],
    )
  ).rows[0].id

  deps = {
    getUser: async (jwt) => (Object.values(users).includes(jwt) ? { id: jwt } : null),
    rpc: serviceRpc(db),
    inviteUser: async ({ email, role, full_name, language }) => {
      const r = await db.query<{ id: string }>(
        `insert into auth.users (email, raw_app_meta_data, raw_user_meta_data)
         values ($1, $2, $3) returning id`,
        [email, JSON.stringify({ role }), JSON.stringify({ full_name, language })],
      )
      return { id: r.rows[0].id }
    },
  }
})

describe('Criterion 8 — RLS direct queries', () => {
  it('sales sees own + unassigned leads, NEVER leads assigned to another sales user', async () => {
    const rows = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string }>(`select id from public.leads`)).rows.map((r) => r.id),
      users.sales1,
    )
    expect(rows).toContain(leadSales1Id)
    expect(rows).toContain(leadUnassignedId)
    expect(rows).not.toContain(leadSales2Id)
  })

  it('sales cannot delete or archive a vehicle, nor edit non-price/status columns', async () => {
    const delRes = await asRole(
      db,
      'authenticated',
      () => db.query(`delete from public.vehicles where id = $1`, [vehicleId]),
      users.sales1,
    )
    expect(delRes.affectedRows).toBe(0)

    await expect(
      asRole(db, 'authenticated', () => db.query(`update public.vehicles set status = 'archived' where id = $1`, [vehicleId]), users.sales1),
    ).rejects.toThrow(/sales_cannot_unpublish/)

    await expect(
      asRole(db, 'authenticated', () => db.query(`update public.vehicles set version = 'Hacked' where id = $1`, [vehicleId]), users.sales1),
    ).rejects.toThrow(/sales_can_only_edit_price_and_status/)
  })

  it('sales cannot update site_settings', async () => {
    const updRes = await asRole(
      db,
      'authenticated',
      () => db.query(`update public.site_settings set business_name = 'X' where id = 1`),
      users.sales1,
    )
    expect(updRes.affectedRows).toBe(0)
  })

  it('content cannot read leads or customers, and cannot edit non-content site_settings', async () => {
    const leads = await asRole(db, 'authenticated', () => db.query(`select id from public.leads`), users.content)
    expect(leads.rows).toHaveLength(0)

    const customers = await asRole(db, 'authenticated', () => db.query(`select id from public.customers where id = $1`, [customer2Id]), users.content)
    expect(customers.rows).toHaveLength(0)

    await expect(
      asRole(db, 'authenticated', () => db.query(`update public.site_settings set phone = '+213555000999' where id = 1`), users.content),
    ).rejects.toThrow(/forbidden_settings_change/)
  })
})

describe('invite-user & set-role Edge Functions', () => {
  it('blocks unauthenticated, sales, and content callers', async () => {
    expect((await handleInviteUser(post('invite-user', { email: 'x@aa13.test', full_name: 'X Y', role: 'sales' }), deps)).status).toBe(401)
    expect((await handleInviteUser(post('invite-user', { email: 'x@aa13.test', full_name: 'X Y', role: 'sales' }, users.sales1), deps)).status).toBe(403)
    expect((await handleInviteUser(post('invite-user', { email: 'x@aa13.test', full_name: 'X Y', role: 'sales' }, users.content), deps)).status).toBe(403)
    expect((await handleSetRole(post('set-role', { user_id: users.sales2, role: 'admin' }, users.sales1), deps)).status).toBe(403)
    expect((await handleSetRole(post('set-role', { user_id: users.sales2, role: 'admin' }, users.content), deps)).status).toBe(403)
  })

  it('admin can invite sales/content but NEVER owner', async () => {
    const okRes = await handleInviteUser(
      post('invite-user', { email: 'new.sales@aa13.test', full_name: 'New Sales', phone: '0555112233', role: 'sales', language: 'ar' }, users.admin),
      deps,
    )
    expect(okRes.status).toBe(200)
    const okJson = (await okRes.json()) as { ok: boolean; user: { id: string; role: string; is_active: boolean } }
    expect(okJson.ok).toBe(true)
    expect(okJson.user.role).toBe('sales')
    expect(okJson.user.is_active).toBe(true)

    const prof = await db.query<{ phone: string; language: string }>(`select phone, language from public.profiles where id = $1`, [okJson.user.id])
    expect(prof.rows[0]).toEqual({ phone: '+213555112233', language: 'ar' })

    const ownerInvite = await handleInviteUser(
      post('invite-user', { email: 'rogue@aa13.test', full_name: 'Rogue', role: 'owner' }, users.admin),
      deps,
    )
    expect(ownerInvite.status).toBe(403)
    expect(((await ownerInvite.json()) as { error: string }).error).toBe('owner_protected')
  })

  it('admin cannot modify or deactivate owner nor promote anyone to owner', async () => {
    const demoteOwner = await handleSetRole(post('set-role', { user_id: users.owner, role: 'admin' }, users.admin), deps)
    expect(demoteOwner.status).toBe(403)
    expect(((await demoteOwner.json()) as { error: string }).error).toBe('owner_protected')

    const disableOwner = await handleSetRole(post('set-role', { user_id: users.owner, is_active: false }, users.admin), deps)
    expect(disableOwner.status).toBe(403)

    const promote = await handleSetRole(post('set-role', { user_id: users.sales2, role: 'owner' }, users.admin), deps)
    expect(promote.status).toBe(403)
    expect(((await promote.json()) as { error: string }).error).toBe('owner_protected')
  })

  it('cannot demote or deactivate the last active owner, and logs role changes in activity_logs', async () => {
    // Owner cannot modify self
    const selfRes = await handleSetRole(post('set-role', { user_id: users.owner, is_active: false }, users.owner), deps)
    expect(selfRes.status).toBe(403)

    // Even direct DB call prevents demoting/deactivating last owner
    await expect(serviceRpc(db)('admin_set_role', { p_actor: users.owner, p_target: users.owner, p_role: 'admin' })).rejects.toThrow(/last_owner/)

    // Valid role change by admin on sales2 -> content, logged in activity_logs
    const changeRes = await handleSetRole(post('set-role', { user_id: users.sales2, role: 'content' }, users.admin), deps)
    expect(changeRes.status).toBe(200)

    const logs = await db.query<{ action: string; actor_id: string; before: { role: string }; after: { role: string } }>(
      `select action, actor_id, before, after from public.activity_logs where entity = 'profiles' and entity_id = $1 order by created_at desc limit 1`,
      [users.sales2],
    )
    expect(logs.rows[0].action).toBe('set_role')
    expect(logs.rows[0].actor_id).toBe(users.admin)
    expect(logs.rows[0].before.role).toBe('sales')
    expect(logs.rows[0].after.role).toBe('content')
  })
})
