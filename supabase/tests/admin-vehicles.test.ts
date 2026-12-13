// Criterion 5, vehicle duplication, and sales vehicle permissions on PGlite.
import { beforeAll, describe, expect, it } from 'vitest'

import { validateVehicleForPublish } from '../../src/lib/vehicle/publishValidation.ts'
import { asRole, createTestDb, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let salesId: string
let brandId: string
let modelId: string
let featureId: string

beforeAll(async () => {
  db = await createTestDb()
  ownerId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('o6@aa13.test', '{"role":"owner"}') returning id`)
  ).rows[0].id
  salesId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('s6@aa13.test', '{"role":"sales"}') returning id`)
  ).rows[0].id

  brandId = (await db.query<{ id: string }>(`select id from public.brands where slug = 'peugeot' limit 1`)).rows[0].id
  modelId = (await db.query<{ id: string }>(`select id from public.models where brand_id = $1 limit 1`, [brandId])).rows[0].id
  featureId = (await db.query<{ id: string }>(`select id from public.features limit 1`)).rows[0].id
})

describe('Criterion 5 — publish validation & step mapping', () => {
  it('flags missing required fields, used mileage, < 4 photos, and missing cover with exact step numbers', () => {
    const res = validateVehicleForPublish({
      images: [{ is_cover: false }, { is_cover: false }, { is_cover: false }],
      brand_id: '',
      model_id: '',
      year: null,
      condition: 'used',
      mileage_km: null,
      fuel: '',
      transmission: '',
      price_type: 'fixed',
      price_dzd: null,
    })

    expect(res.valid).toBe(false)
    expect(res.errors.map((e) => [e.field, e.step])).toEqual([
      ['photos', 1],
      ['cover', 1],
      ['brand', 2],
      ['model', 2],
      ['year', 3],
      ['mileage', 3],
      ['fuel', 3],
      ['transmission', 3],
      ['price', 4],
    ])
  })

  it('allows new vehicle without mileage and on_request price when 4 photos + cover exist', () => {
    const res = validateVehicleForPublish({
      images: [{ is_cover: true }, { is_cover: false }, { is_cover: false }, { is_cover: false }],
      brand_id: brandId,
      model_id: modelId,
      year: 2026,
      condition: 'new',
      mileage_km: null,
      fuel: 'essence',
      transmission: 'automatique',
      price_type: 'on_request',
      price_dzd: null,
    })
    expect(res.valid).toBe(true)
    expect(res.errors).toEqual([])
  })

  it('DB trigger blocks publishing with 3 photos and allows publishing once 4th photo + cover are added', async () => {
    const draft = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{ id: string; reference: string }>(
            `insert into public.vehicles (brand_id, model_id, year, condition, mileage_km, fuel, transmission, price_dzd, price_type, status)
             values ($1, $2, 2022, 'used', 45000, 'diesel', 'manuelle', 4200000, 'negotiable', 'draft')
             returning id, reference`,
            [brandId, modelId],
          )
        ).rows[0],
      ownerId,
    )

    // Insert 3 photos (with 1 cover) -> still fails DB publish check
    await asRole(
      db,
      'authenticated',
      async () => {
        for (let i = 0; i < 3; i++) {
          await db.query(
            `insert into public.vehicle_images (vehicle_id, storage_path, sort_order, is_cover) values ($1, $2, $3, $4)`,
            [draft.id, `test/${i}.webp`, i, i === 0],
          )
        }
      },
      ownerId,
    )

    await expect(
      asRole(db, 'authenticated', () => db.query(`update public.vehicles set status = 'available' where id = $1`, [draft.id]), ownerId),
    ).rejects.toThrow(/vehicle_not_publishable/)

    // Add 4th photo -> publish succeeds
    await asRole(
      db,
      'authenticated',
      async () => {
        await db.query(`insert into public.vehicle_images (vehicle_id, storage_path, sort_order, is_cover) values ($1, 'test/3.webp', 3, false)`, [
          draft.id,
        ])
        await db.query(`update public.vehicles set status = 'available' where id = $1`, [draft.id])
      },
      ownerId,
    )

    const updated = await db.query<{ status: string; published_at: string | null }>(`select status, published_at from public.vehicles where id = $1`, [
      draft.id,
    ])
    expect(updated.rows[0].status).toBe('available')
    expect(updated.rows[0].published_at).not.toBeNull()
  })
})

describe('admin_duplicate_vehicle & sales vehicle permissions', () => {
  it('duplicates business fields and features as draft without photos, reference, or stats', async () => {
    const srcId = await asRole(
      db,
      'authenticated',
      async () => {
        const v = (
          await db.query<{ id: string }>(
            `insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, price_dzd, price_type, status, is_featured, inspection_points)
             values ($1, $2, 'GT Line', 2023, 'used', 22000, 'essence', 'automatique', 5900000, 'fixed', 'draft', true, '[{"label_fr":"Moteur contrôlé","status":"ok"}]'::jsonb)
             returning id`,
            [brandId, modelId],
          )
        ).rows[0].id
        await db.query(`insert into public.vehicle_features (vehicle_id, feature_id) values ($1, $2)`, [v, featureId])
        for (let i = 0; i < 4; i++) {
          await db.query(`insert into public.vehicle_images (vehicle_id, storage_path, sort_order, is_cover) values ($1, $2, $3, $4)`, [
            v,
            `dup/${i}.webp`,
            i,
            i === 0,
          ])
        }
        await db.query(`update public.vehicles set status = 'available' where id = $1`, [v])
        return v
      },
      ownerId,
    )

    const dupId = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string }>(`select public.admin_duplicate_vehicle($1) as id`, [srcId])).rows[0].id,
      ownerId,
    )

    const src = (await db.query<{ reference: string }>(`select reference from public.vehicles where id = $1`, [srcId])).rows[0]
    const dup = (
      await db.query<{ reference: string; status: string; is_featured: boolean; published_at: string | null; version: string }>(
        `select reference, status, is_featured, published_at, version from public.vehicles where id = $1`,
        [dupId],
      )
    ).rows[0]

    expect(dup.version).toBe('GT Line')
    expect(dup.status).toBe('draft')
    expect(dup.is_featured).toBe(false)
    expect(dup.published_at).toBeNull()
    expect(dup.reference).not.toBe(src.reference)

    const dupImages = await db.query<{ n: number }>(`select count(*)::int n from public.vehicle_images where vehicle_id = $1`, [dupId])
    const dupFeatures = await db.query<{ n: number }>(`select count(*)::int n from public.vehicle_features where vehicle_id = $1`, [dupId])
    expect(dupImages.rows[0].n).toBe(0)
    expect(dupFeatures.rows[0].n).toBe(1)
  })

  it('sales can edit price and status, cannot create, duplicate, or archive vehicles', async () => {
    const pubVehicle = (await db.query<{ id: string }>(`select id from public.vehicles where status = 'available' limit 1`)).rows[0].id

    // Sales can edit price and status
    await asRole(
      db,
      'authenticated',
      () => db.query(`update public.vehicles set price_dzd = 5500000, status = 'reserved' where id = $1`, [pubVehicle]),
      salesId,
    )

    // Sales cannot insert a vehicle
    await expect(
      asRole(db, 'authenticated', () => db.query(`insert into public.vehicles (brand_id) values ($1)`, [brandId]), salesId),
    ).rejects.toThrow()

    // Sales cannot archive a vehicle
    await expect(
      asRole(db, 'authenticated', () => db.query(`update public.vehicles set status = 'archived' where id = $1`, [pubVehicle]), salesId),
    ).rejects.toThrow(/sales_cannot_unpublish/)

    // Sales cannot duplicate
    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_duplicate_vehicle($1)`, [pubVehicle]), salesId),
    ).rejects.toThrow(/forbidden/)
  })
})
