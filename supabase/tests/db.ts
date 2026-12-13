// Embedded Postgres (PGlite) with minimal stubs of Supabase's auth/storage schemas and API roles,
// then every migration (+ seed). Shared by `npm run db:test` and the Vitest suites.
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import path from 'node:path'

export const ROOT = path.resolve(import.meta.dirname, '..', '..')

const STUB = `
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

export interface TestDbOptions {
  root?: string
  /** Re-run migrations and seed a second time (idempotency check) */
  twice?: boolean
  seed?: boolean
  log?: (line: string) => void
}

export async function createTestDb({ root = ROOT, twice = false, seed = true, log = () => {} }: TestDbOptions = {}) {
  const db = new PGlite()
  await db.exec(STUB)
  const dir = path.join(root, 'supabase', 'migrations')
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (let pass = 0; pass < (twice ? 2 : 1); pass++) {
    for (const f of files) {
      try {
        await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'))
        if (!pass) log(`migration ok    ${f}`)
      } catch (e) {
        throw new Error(`${pass ? 're-run' : 'migration'} FAIL ${f}: ${(e as Error).message}`)
      }
    }
  }
  if (twice) log('migrations re-run ok (idempotent)')
  if (seed) {
    const sql = fs.readFileSync(path.join(root, 'supabase', 'seed.sql'), 'utf8')
    for (let pass = 0; pass < (twice ? 2 : 1); pass++) await db.exec(sql)
    log(`seed ok (x${twice ? 2 : 1})`)
  }
  return db
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>

/** Runs `fn` as a Supabase API role (claims set like PostgREST does), then back to postgres. */
export async function asRole<T>(
  db: TestDb,
  role: 'anon' | 'authenticated' | 'service_role',
  fn: () => Promise<T>,
  sub?: string,
): Promise<T> {
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(sub ? { sub, role } : { role })])
  await db.exec(`set role ${role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
    await db.query(`select set_config('request.jwt.claims', '', false)`)
  }
}

/** rpc() as the Edge Functions do it: service role, PostgREST-style named arguments. */
export function serviceRpc(db: TestDb) {
  return async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    const names = Object.keys(args)
    const sql = `select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`
    const values = names.map((n) => (args[n] !== null && typeof args[n] === 'object' ? JSON.stringify(args[n]) : args[n]))
    const res = await asRole(db, 'service_role', () => db.query<{ r: T }>(sql, values))
    return res.rows[0].r
  }
}
