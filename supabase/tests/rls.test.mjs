// Validates the Supabase migrations + seed + RLS matrix on an embedded Postgres (PGlite),
// with minimal stubs of Supabase's auth/storage schemas and API roles. Run: npm run db:test
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2] ?? path.resolve(import.meta.dirname, '..', '..')
const db = new PGlite()

const stub = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema storage;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_app_meta_data jsonb default '{}', raw_user_meta_data jsonb default '{}');
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant execute on function auth.jwt(), auth.uid() to anon, authenticated, service_role;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated, service_role;
`
await db.exec(stub)

const migDir = path.join(root, 'supabase', 'migrations')
const files = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()
for (const f of files) {
  const sql = fs.readFileSync(path.join(migDir, f), 'utf8')
  try {
    await db.exec(sql)
    console.log('migration ok   ', f)
  } catch (e) {
    console.error('migration FAIL ', f, e.message)
    process.exit(1)
  }
}
// Idempotency: run everything a second time
for (const f of files) {
  try {
    await db.exec(fs.readFileSync(path.join(migDir, f), 'utf8'))
  } catch (e) {
    console.error('re-run FAIL    ', f, e.message)
    process.exit(1)
  }
}
console.log('migrations re-run ok (idempotent)')

const seed = fs.readFileSync(path.join(root, 'supabase', 'seed.sql'), 'utf8')
try {
  await db.exec(seed)
  await db.exec(seed)
  console.log('seed ok (x2)')
} catch (e) {
  console.error('seed FAIL', e.message)
  process.exit(1)
}

// ---------------- helpers ----------------
let pass = 0
let fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) pass++
  else fail++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`)
}

async function as(role, sub, fn) {
  const claims = role === 'postgres' ? '' : JSON.stringify(sub ? { sub, role } : { role })
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims])
  if (role !== 'postgres') await db.exec(`set role ${role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
    await db.query(`select set_config('request.jwt.claims', '', false)`)
  }
}
async function tryQ(sql, params) {
  try {
    const r = await db.query(sql, params)
    return { ok: true, rows: r.rows, affected: r.affectedRows }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}
const one = async (sql, p) => (await db.query(sql, p)).rows[0]

// ---------------- users ----------------
const users = {}
for (const [name, role] of [['owner', 'owner'], ['admin', 'admin'], ['sales1', 'sales'], ['sales2', 'sales'], ['content', 'content'], ['nobody', null]]) {
  const meta = role ? { role } : {}
  const r = await one(`insert into auth.users (email, raw_app_meta_data) values ($1, $2) returning id`, [`${name}@test.local`, meta])
  users[name] = r.id
}
const prof = await one(`select count(*)::int n, count(*) filter (where is_active)::int active from public.profiles`)
ok('profiles created by trigger, user without role inactive', prof.n === 6 && prof.active === 5, JSON.stringify(prof))

// ---------------- data checks ----------------
const counts = await one(`select (select count(*) from wilayas)::int w, (select count(*) from brands)::int b,
  (select count(*) from models)::int m, (select count(*) from features)::int f,
  (select count(*) from vehicles where is_demo)::int v, (select count(*) from vehicle_images)::int i,
  (select count(*) from social_content)::int s, (select count(*) from testimonials)::int t`)
ok('seed counts (58 wilayas, 25 brands, 12 demo vehicles, 3 social, 0 testimonials)',
  counts.w === 58 && counts.b === 25 && counts.v === 12 && counts.s === 3 && counts.t === 0 && counts.i === 72, JSON.stringify(counts))
const settings = await one(`select phone, whatsapp, email, address_fr, socials, hours, demo_mode from site_settings`)
ok('site_settings contacts empty, demo on', !settings.phone && !settings.whatsapp && !settings.email && !settings.address_fr
  && Object.keys(settings.socials).length === 0 && Object.keys(settings.hours).length === 0 && settings.demo_mode)
const refs = (await db.query(`select reference, slug, status from vehicles order by reference`)).rows
ok('references AA13-0001..0012', refs[0].reference === 'AA13-0001' && refs[11].reference === 'AA13-0012', refs[0].slug)
ok('slug format brand-model-version-year-reference', /^renault-clio-evolution-1-5-dci-2023-aa13-0001$/.test(refs[0].slug), refs[0].slug)

// ---------------- anon ----------------
await as('anon', null, async () => {
  const pv = await tryQ(`select count(*)::int n from public_vehicles`)
  ok('anon reads public_vehicles (12 in demo mode)', pv.ok && pv.rows[0].n === 12, JSON.stringify(pv))
  const card = await tryQ(`select brand_name, model_name, cover_path, second_image_path, image_count, price_dzd from public_vehicles where reference='AA13-0012'`)
  ok('public_vehicles joins brand/model/cover, hides on_request price', card.ok && card.rows[0].cover_path === '/demo/front.svg' && card.rows[0].price_dzd === null && card.rows[0].image_count === 6, JSON.stringify(card.rows?.[0]))
  for (const t of ['customers', 'leads', 'lead_notes', 'profiles', 'analytics_events', 'activity_logs', 'telegram_links', 'telegram_link_codes', 'telegram_pending_actions', 'notifications', 'reservations', 'appointments', 'push_subscriptions']) {
    const r = await tryQ(`select * from public.${t} limit 1`)
    ok(`anon cannot read ${t}`, !r.ok, r.error)
  }
  const ss = await tryQ(`select * from site_settings`)
  ok('anon cannot select * from site_settings (column grants)', !ss.ok, ss.error)
  const pss = await tryQ(`select business_name, demo_mode from public_site_settings`)
  ok('anon reads public_site_settings', pss.ok && pss.rows[0].business_name === 'ALLIANCE AUTO 13')
  const vcol = await tryQ(`select created_by from vehicles limit 1`)
  ok('anon cannot read vehicles.created_by', !vcol.ok, vcol.error)
  const inserts = [
    `insert into leads (type) values ('info')`,
    `insert into customers (phone) values ('+213555000000')`,
    `insert into analytics_events (session_id, event) values ('x','page_view')`,
    `insert into vehicles (brand_id) select id from brands limit 1`,
    `insert into brands (name, slug) values ('X','x')`,
    `insert into testimonials (author_name, body_fr) values ('X','y')`,
    `update site_settings set demo_mode = false`,
    `delete from vehicle_images`,
    `insert into storage.objects (bucket_id, name) values ('vehicle-media','x.jpg')`,
  ]
  for (const s of inserts) {
    const r = await tryQ(s)
    ok(`anon write blocked: ${s.slice(0, 45)}`, !r.ok || r.affected === 0, r.error || `affected=${r.affected}`)
  }
  const rpc = await tryQ(`select public.next_vehicle_reference()`)
  ok('anon cannot burn vehicle references via RPC', !rpc.ok, rpc.error)
})

// draft vehicle invisible
await db.exec(`insert into vehicles (brand_id, model_id, version, year, is_demo) select b.id, m.id, 'Draft test', 2024, false from brands b join models m on m.brand_id=b.id where b.slug='toyota' and m.slug='yaris'`)
await as('anon', null, async () => {
  const r = await tryQ(`select count(*)::int n from vehicles where version='Draft test'`)
  ok('draft vehicle invisible to anon (table and view)', r.ok && r.rows[0].n === 0)
})

// demo mode off → nothing public
await db.exec(`update site_settings set demo_mode = false`)
await as('anon', null, async () => {
  const r = await tryQ(`select count(*)::int n from public_vehicles`)
  ok('demo mode off hides demo vehicles', r.ok && r.rows[0].n === 0, JSON.stringify(r.rows))
  const s = await tryQ(`select count(*)::int n from social_content`)
  ok('demo mode off hides demo social content', s.ok && s.rows[0].n === 0)
})
await db.exec(`update site_settings set demo_mode = true`)

// sold > 30 days → not public
await db.exec(`update vehicles set sold_at = now() - interval '31 days' where status='sold'`)
await as('anon', null, async () => {
  const r = await tryQ(`select count(*)::int n from public_vehicles where status='sold'`)
  ok('sold > 30 days not public', r.ok && r.rows[0].n === 0)
})
await db.exec(`update vehicles set sold_at = now() - interval '5 days' where status='sold'`)

// ---------------- publication rule ----------------
const draft = await one(`select id from vehicles where version='Draft test'`)
const pub = await tryQ(`update vehicles set status='available' where id=$1`, [draft.id])
ok('publish without photos/fields refused', !pub.ok && /vehicle_not_publishable/.test(pub.error), pub.error)

// ---------------- leads & roles ----------------
const veh = await one(`select id from vehicles where reference='AA13-0008'`)
const cust = await one(`insert into customers (full_name, phone) values ('Client Test', '+213555123456') returning id`)
const l1 = await one(`insert into leads (customer_id, vehicle_id, type, source, assigned_to) values ($1,$2,'info','tiktok',$3) returning id, reference`, [cust.id, veh.id, users.sales2])
const l2 = await one(`insert into leads (customer_id, vehicle_id, type, source) values ($1,$2,'test_drive','direct') returning id`, [cust.id, veh.id])
ok('lead reference D-000001', l1.reference === 'D-000001', l1.reference)
const lost = await tryQ(`update leads set status='lost' where id=$1`, [l2.id])
ok('lost without reason refused', !lost.ok, lost.error)

await as('authenticated', users.sales1, async () => {
  const r = await tryQ(`select id from leads`)
  ok('sales1 sees only unassigned lead (not sales2\'s)', r.ok && r.rows.length === 1 && r.rows[0].id === l2.id, JSON.stringify(r.rows))
  const u = await tryQ(`update leads set status='contacted' where id=$1`, [l1.id])
  ok('sales1 cannot update sales2 lead', u.ok && u.affected === 0)
  const give = await tryQ(`update leads set assigned_to=$2 where id=$1`, [l2.id, users.sales2])
  ok('sales1 cannot hand an unassigned lead to someone else', !give.ok, give.error)
  const take = await tryQ(`update leads set assigned_to=$2, status='contacted' where id=$1`, [l2.id, users.sales1])
  ok('sales1 can take an unassigned lead', take.ok && take.affected === 1)
  const note = await tryQ(`insert into lead_notes (lead_id, author_id, body) values ($1,$2,'Rappeler samedi')`, [l2.id, users.sales1])
  ok('sales1 adds a note on own lead', note.ok)
  const del = await tryQ(`delete from vehicles where id=$1`, [veh.id])
  ok('sales cannot delete vehicles', !del.ok || del.affected === 0)
  const price = await tryQ(`update vehicles set price_dzd = 7700000 where id=$1`, [veh.id])
  ok('sales can change price', price.ok && price.affected === 1, price.error)
  const ver = await tryQ(`update vehicles set version = 'Hack' where id=$1`, [veh.id])
  ok('sales cannot change other vehicle fields', !ver.ok, ver.error)
  const st = await tryQ(`update site_settings set phone = '+213555000000'`)
  ok('sales cannot edit settings', !st.ok || st.affected === 0, st.error)
  const al = await tryQ(`select count(*)::int n from activity_logs`)
  ok('sales cannot read activity logs', al.ok && al.rows[0].n === 0)
  const kpi = await tryQ(`select * from kpi_overview`)
  ok('kpi_overview runs for sales (RLS-scoped)', kpi.ok, kpi.error)
  const cust2 = await tryQ(`select count(*)::int n from customers`)
  ok('sales sees customer of a visible lead', cust2.ok && cust2.rows[0].n === 1)
  const rl = await tryQ(`update profiles set role='admin' where id=$1`, [users.sales1])
  ok('sales cannot promote self', !rl.ok, rl.error)
  const nm = await tryQ(`update profiles set full_name='Vendeur 1' where id=$1`, [users.sales1])
  ok('sales can edit own name', nm.ok && nm.affected === 1, nm.error)
  const tg = await tryQ(`select * from telegram_links`)
  ok('authenticated cannot read telegram_links', !tg.ok, tg.error)
})

await as('authenticated', users.content, async () => {
  const h = await tryQ(`update site_settings set homepage = homepage || '{"x":1}'::jsonb`)
  ok('content can edit homepage texts', h.ok && h.affected === 1, h.error)
  const p = await tryQ(`update site_settings set phone='+213555000000'`)
  ok('content cannot edit contact fields', !p.ok, p.error)
  const l = await tryQ(`select count(*)::int n from leads`)
  ok('content sees no leads', l.ok && l.rows[0].n === 0)
  const t = await tryQ(`insert into testimonials (author_name, body_fr, is_published, consent_given) values ('A','B',true,false)`)
  ok('testimonial cannot be published without consent', !t.ok, t.error)
  await db.exec(`update site_settings set homepage = homepage - 'x'`).catch(() => {})
})

await as('authenticated', users.admin, async () => {
  const r = await tryQ(`update profiles set role='sales' where id=$1`, [users.owner])
  ok('admin cannot change the owner', !r.ok, r.error)
  const p = await tryQ(`update profiles set role='owner' where id=$1`, [users.sales1])
  ok('admin cannot promote to owner', !p.ok, p.error)
  const a = await tryQ(`update profiles set role='content' where id=$1`, [users.sales2])
  ok('admin can change a sales role', a.ok && a.affected === 1, a.error)
  const all = await tryQ(`select count(*)::int n from leads`)
  ok('admin sees all leads', all.ok && all.rows[0].n === 2)
  const res = await tryQ(`insert into reservations (vehicle_id, lead_id, deposit_dzd, created_by) values ($1,$2,500000,$3)`, [veh.id, l1.id, users.admin])
  ok('admin creates reservation', res.ok, res.error)
})
const vs = await one(`select status from vehicles where id=$1`, [veh.id])
ok('active reservation sets vehicle reserved', vs.status === 'reserved', vs.status)

await as('authenticated', users.nobody, async () => {
  const r = await tryQ(`select count(*)::int n from leads`)
  ok('inactive profile sees no leads', r.ok && r.rows[0].n === 0)
  const v = await tryQ(`select count(*)::int n from vehicles`)
  ok('inactive profile sees only public vehicles', v.ok && v.rows[0].n === 12, JSON.stringify(v.rows))
})

const logs = await one(`select count(*)::int n, count(*) filter (where entity='profiles')::int roles,
  count(*) filter (where actor_channel='app')::int app from activity_logs`)
ok('activity_logs written (incl. role change, actor app)', logs.n > 0 && logs.roles >= 1 && logs.app >= 1, JSON.stringify(logs))
const ao = await tryQ(`update activity_logs set action='x'`)
ok('activity_logs append-only', !ao.ok, ao.error)

const kpi = await one(`select * from kpi_overview`)
ok('kpi_overview (owner view as postgres)', kpi.vehicles_available >= 1, JSON.stringify(kpi))

// storage
await as('authenticated', users.sales1, async () => {
  const r = await tryQ(`insert into storage.objects (bucket_id, name) values ('vehicle-media','a.jpg')`)
  ok('sales cannot upload vehicle photos', !r.ok, r.error)
})
await as('authenticated', users.admin, async () => {
  const r = await tryQ(`insert into storage.objects (bucket_id, name) values ('vehicle-media','a.jpg')`)
  ok('admin uploads vehicle photos', r.ok, r.error)
})
const b = await one(`select count(*)::int n from storage.buckets`)
ok('3 buckets', b.n === 3)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
