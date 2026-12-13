"""Generates src/lib/data/demo/dataset.ts from the same data as supabase/seed.sql (gen_seed.py)."""
import json, sys, runpy, os
import tempfile
here = os.path.dirname(os.path.abspath(__file__))
root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(here)
_tmp = os.path.join(tempfile.gettempdir(), 'aa13_seed_tmp.sql')
sys.argv = [sys.argv[0], _tmp]
g = runpy.run_path(os.path.join(here, 'gen_seed.py'), run_name='seed')

slug = g['slug']
brands, features, V, inspection = g['brands'], g['features'], g['V'], g['inspection']

def uid(prefix, n):
    return f'00000000-0000-4000-{prefix}-{n:012d}'

B, M = [], []
model_ids = {}
for i, (name, origin, models) in enumerate(brands):
    bid = uid('a000', i + 1)
    B.append({'id': bid, 'name': name, 'slug': slug(name), 'origin': origin, 'sort_order': i * 10})
    for mn, bt in models:
        mid = uid('b000', len(M) + 1)
        M.append({'id': mid, 'brand_id': bid, 'name': mn, 'slug': slug(mn), 'body_type': bt})
        model_ids[(slug(name), slug(mn))] = (mid, bid, name, mn, bt)

F = []
for cat, items in features.items():
    for i, (k, fr, ar) in enumerate(items):
        F.append({'id': uid('c000', len(F) + 1), 'key': k, 'category': cat, 'label_fr': fr, 'label_ar': ar, 'sort_order': i * 10})
fid = {f['key']: f['id'] for f in F}

angles = [('front', 'Vue avant trois-quarts', 'منظر أمامي جانبي'), ('side', 'Profil', 'منظر جانبي'),
          ('rear', 'Vue arrière trois-quarts', 'منظر خلفي جانبي'), ('interior', 'Habitacle', 'المقصورة الداخلية'),
          ('dashboard', 'Poste de conduite', 'لوحة القيادة'), ('wheel', 'Jante', 'الجنط')]
VEH, IMG, VID, VF = [], [], [], []
n = len(V)
for i, r in enumerate(V):
    (b, m, ver, yr, cond, km, fuel, tr, hp, eng, col, doors, seats, orig, fh, price, pt, status, feat, feats, dfr, dar) = r
    mid, bid, bname, mname, bt = model_ids[(b, m)]
    ref = f'AA13-{i + 1:04d}'
    vid = uid('d000', i + 1)
    VEH.append({
        'id': vid, 'reference': ref, 'slug': slug(f'{bname} {mname} {ver} {yr} {ref}'),
        'brand_id': bid, 'model_id': mid, 'version': ver, 'year': yr, 'condition': cond, 'mileage_km': km,
        'fuel': fuel, 'transmission': tr, 'body_type': bt, 'power_hp': hp, 'engine': eng, 'color_ext': col,
        'color_int': None, 'doors': doors, 'seats': seats, 'origin': orig, 'first_hand': fh, 'wilaya_code': None,
        'price_dzd': price, 'price_type': pt, 'status': status, 'is_featured': feat,
        'description_fr': dfr, 'description_ar': dar,
        'inspection_points': inspection if cond == 'used' else inspection[:3],
        # minutes before "now": the last inserted vehicle is the most recent one, as with the SQL seed
        'published_minutes_ago': (n - i) * 60 * 18,
        'sold_days_ago': 5 if status == 'sold' else None,
        'is_demo': True,
    })
    for j, (a, afr, aar) in enumerate(angles):
        IMG.append({'id': uid('e000', len(IMG) + 1), 'vehicle_id': vid, 'storage_path': f'/demo/{a}.svg', 'width': 1600, 'height': 1200,
                    'sort_order': j, 'is_cover': j == 0, 'alt_fr': 'Photo démo — ' + afr, 'alt_ar': 'صورة تجريبية — ' + aar})
    if feat:
        VID.append({'id': uid('f000', len(VID) + 1), 'vehicle_id': vid, 'kind': 'tiktok', 'url': 'https://www.tiktok.com/',
                    'storage_path': None, 'thumbnail_path': '/demo/video.svg', 'sort_order': 0})
    for k in feats:
        VF.append({'vehicle_id': vid, 'feature_id': fid[k]})

# Same 3 demo social_content rows as the seed (tucson, corolla, glc), published, flagged demo
SOC = []
for title, model_slug, ord_ in [('Vidéo démo — Hyundai Tucson', 'tucson', 1), ('Vidéo démo — Toyota Corolla', 'corolla', 2),
                                ('Vidéo démo — Mercedes-Benz GLC', 'glc', 3)]:
    mid = next(m['id'] for m in M if m['slug'] == model_slug)
    veh = next(v for v in VEH if v['model_id'] == mid)
    SOC.append({'id': uid('f100', ord_), 'platform': 'tiktok', 'url': 'https://www.tiktok.com/', 'thumbnail_path': '/demo/video.svg',
                'title': title, 'vehicle_id': veh['id'], 'is_featured': True, 'is_published': True, 'sort_order': ord_, 'is_demo': True})
WIL = [{'code': c, 'name_fr': f, 'name_ar': a} for c, f, a in g['wilayas']]

def js(x):
    return json.dumps(x, ensure_ascii=False, indent=1)

out = f"""// GENERATED from the same source as supabase/seed.sql — do not edit by hand.
// Local mirror of the demo seed, used only while Supabase is not configured (see lib/data/source.ts).
/* eslint-disable */
import type {{ BrandRow, FeatureRow, HomepageSettings, ModelRow, SocialContentRow, VehicleFeatureRow, VehicleImageRow, VehicleVideoRow, WilayaRow }} from '@/types/database'
import type {{ DemoVehicle }} from './types'

type NoTs<T> = Omit<T, 'created_at' | 'updated_at'>

export const DEMO_BRANDS: NoTs<Omit<BrandRow, 'logo_url' | 'is_active'>>[] = {js(B)}

export const DEMO_MODELS: NoTs<Omit<ModelRow, 'is_active'>>[] = {js(M)}

export const DEMO_FEATURES: NoTs<FeatureRow>[] = {js(F)}

export const DEMO_VEHICLES: DemoVehicle[] = {js(VEH)}

export const DEMO_IMAGES: NoTs<VehicleImageRow>[] = {js(IMG)}

export const DEMO_VIDEOS: NoTs<VehicleVideoRow>[] = {js(VID)}

export const DEMO_VEHICLE_FEATURES: NoTs<VehicleFeatureRow>[] = {js(VF)}

export const DEMO_SOCIAL: NoTs<SocialContentRow>[] = {js(SOC)}

/** site_settings.homepage as seeded (headline, why points, empty FAQ) */
export const DEMO_HOMEPAGE: HomepageSettings = {js(g['homepage'])}

export const DEMO_WILAYAS: NoTs<WilayaRow>[] = {js(WIL)}
"""
os.makedirs(os.path.join(root, 'src/lib/data/demo'), exist_ok=True)
open(os.path.join(root, 'src/lib/data/demo/dataset.ts'), 'w', encoding='utf-8', newline='\n').write(out)
print('vehicles', len(VEH), 'images', len(IMG), 'videos', len(VID), 'vf', len(VF))
