import sys, json
# Usage: python scripts/gen_seed.py supabase/seed.sql   (then: python scripts/gen_demo_ts.py)

out_path = sys.argv[1]

def q(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, (dict, list)):
        return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    return "'" + str(v).replace("'", "''") + "'"

def slug(s):
    import unicodedata, re
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

L = []
w = L.append
w('-- =============================================================================')
w('-- ALLIANCE AUTO 13 — seed (generated). Reference data + clearly flagged demo data.')
w('-- Runs after migrations on `supabase db reset`. Idempotent (on conflict).')
w('-- Contact fields of site_settings stay EMPTY: zero invented business data.')
w('-- =============================================================================')
w('')

# ---------------- wilayas ----------------
wilayas = [
 ('01','Adrar','أدرار'),('02','Chlef','الشلف'),('03','Laghouat','الأغواط'),('04','Oum El Bouaghi','أم البواقي'),
 ('05','Batna','باتنة'),('06','Béjaïa','بجاية'),('07','Biskra','بسكرة'),('08','Béchar','بشار'),
 ('09','Blida','البليدة'),('10','Bouira','البويرة'),('11','Tamanrasset','تمنراست'),('12','Tébessa','تبسة'),
 ('13','Tlemcen','تلمسان'),('14','Tiaret','تيارت'),('15','Tizi Ouzou','تيزي وزو'),('16','Alger','الجزائر'),
 ('17','Djelfa','الجلفة'),('18','Jijel','جيجل'),('19','Sétif','سطيف'),('20','Saïda','سعيدة'),
 ('21','Skikda','سكيكدة'),('22','Sidi Bel Abbès','سيدي بلعباس'),('23','Annaba','عنابة'),('24','Guelma','قالمة'),
 ('25','Constantine','قسنطينة'),('26','Médéa','المدية'),('27','Mostaganem','مستغانم'),('28',"M'Sila",'المسيلة'),
 ('29','Mascara','معسكر'),('30','Ouargla','ورقلة'),('31','Oran','وهران'),('32','El Bayadh','البيض'),
 ('33','Illizi','إليزي'),('34','Bordj Bou Arréridj','برج بوعريريج'),('35','Boumerdès','بومرداس'),('36','El Tarf','الطارف'),
 ('37','Tindouf','تندوف'),('38','Tissemsilt','تيسمسيلت'),('39','El Oued','الوادي'),('40','Khenchela','خنشلة'),
 ('41','Souk Ahras','سوق أهراس'),('42','Tipaza','تيبازة'),('43','Mila','ميلة'),('44','Aïn Defla','عين الدفلى'),
 ('45','Naâma','النعامة'),('46','Aïn Témouchent','عين تموشنت'),('47','Ghardaïa','غرداية'),('48','Relizane','غليزان'),
 ('49','Timimoun','تيميمون'),('50','Bordj Badji Mokhtar','برج باجي مختار'),('51','Ouled Djellal','أولاد جلال'),('52','Béni Abbès','بني عباس'),
 ('53','In Salah','عين صالح'),('54','In Guezzam','عين قزام'),('55','Touggourt','تقرت'),('56','Djanet','جانت'),
 ('57',"El M'Ghair",'المغير'),('58','El Meniaa','المنيعة'),
]
assert len(wilayas) == 58
w('-- 58 wilayas')
w('insert into public.wilayas (code, name_fr, name_ar) values')
w(',\n'.join(f'  ({q(c)}, {q(f)}, {q(a)})' for c, f, a in wilayas))
w('on conflict (code) do update set name_fr = excluded.name_fr, name_ar = excluded.name_ar;')
w('')

# ---------------- brands & models ----------------
E, A, M = 'europe', 'asia', 'america'
brands = [
 ('Renault', E, [('Clio','citadine'),('Symbol','berline'),('Megane','compacte'),('Captur','suv'),('Austral','suv'),('Kangoo','utilitaire'),('Master','utilitaire')]),
 ('Dacia', E, [('Logan','berline'),('Sandero','citadine'),('Sandero Stepway','citadine'),('Duster','suv'),('Jogger','monospace'),('Dokker','utilitaire')]),
 ('Peugeot', E, [('208','citadine'),('2008','suv'),('301','berline'),('308','compacte'),('3008','suv'),('5008','suv'),('Partner','utilitaire'),('Landtrek','pickup')]),
 ('Citroën', E, [('C3','citadine'),('C3 Aircross','suv'),('C4','compacte'),('C-Elysée','berline'),('C5 Aircross','suv'),('Berlingo','utilitaire')]),
 ('Volkswagen', E, [('Polo','citadine'),('Golf','compacte'),('Jetta','berline'),('Passat','berline'),('T-Roc','suv'),('Tiguan','suv'),('Touareg','suv'),('Caddy','utilitaire'),('Amarok','pickup')]),
 ('Seat', E, [('Ibiza','citadine'),('Leon','compacte'),('Arona','suv'),('Ateca','suv')]),
 ('Skoda', E, [('Fabia','citadine'),('Scala','compacte'),('Octavia','berline'),('Kamiq','suv'),('Karoq','suv'),('Kodiaq','suv')]),
 ('Fiat', E, [('500','citadine'),('Tipo','berline'),('Doblo','utilitaire'),('Fiorino','utilitaire'),('Scudo','utilitaire')]),
 ('Toyota', A, [('Yaris','citadine'),('Corolla','berline'),('C-HR','suv'),('RAV4','suv'),('Land Cruiser Prado','suv'),('Hilux','pickup'),('Hiace','utilitaire')]),
 ('Hyundai', A, [('i10','citadine'),('i20','citadine'),('Accent','berline'),('Elantra','berline'),('Creta','suv'),('Tucson','suv'),('Santa Fe','suv')]),
 ('Kia', A, [('Picanto','citadine'),('Rio','citadine'),('Cerato','berline'),('Seltos','suv'),('Sportage','suv'),('Sorento','suv')]),
 ('Suzuki', A, [('Alto','citadine'),('Celerio','citadine'),('Swift','citadine'),('Dzire','berline'),('Vitara','suv'),('Jimny','suv')]),
 ('Nissan', A, [('Micra','citadine'),('Sunny','berline'),('Juke','suv'),('Qashqai','suv'),('X-Trail','suv'),('Navara','pickup')]),
 ('Chery', A, [('Arrizo 5','berline'),('Tiggo 2 Pro','suv'),('Tiggo 4 Pro','suv'),('Tiggo 7 Pro','suv'),('Tiggo 8 Pro','suv')]),
 ('Geely', A, [('Emgrand','berline'),('Coolray','suv'),('Atlas','suv'),('Tugella','suv')]),
 ('MG', A, [('MG3','citadine'),('MG5','berline'),('ZS','suv'),('HS','suv'),('RX5','suv')]),
 ('BYD', A, [('Dolphin','compacte'),('Seal','berline'),('Han','berline'),('Atto 3','suv'),('Song Plus','suv')]),
 ('Jetour', A, [('Dashing','suv'),('X70','suv'),('T2','suv')]),
 ('Haval', A, [('Jolion','suv'),('H6','suv'),('H9','suv')]),
 ('Ford', M, [('Fiesta','citadine'),('Focus','compacte'),('Kuga','suv'),('Ranger','pickup'),('Transit','utilitaire')]),
 ('Jeep', M, [('Renegade','suv'),('Compass','suv'),('Grand Cherokee','suv'),('Wrangler','suv')]),
 ('Chevrolet', M, [('Spark','citadine'),('Aveo','berline'),('Cruze','berline'),('Captiva','suv')]),
 ('Mercedes-Benz', E, [('Classe A','compacte'),('Classe C','berline'),('Classe E','berline'),('GLA','suv'),('GLC','suv'),('GLE','suv'),('Vito','utilitaire'),('Sprinter','utilitaire')]),
 ('BMW', E, [('Série 1','compacte'),('Série 3','berline'),('Série 5','berline'),('X1','suv'),('X3','suv'),('X5','suv')]),
 ('Audi', E, [('A3','compacte'),('A4','berline'),('A6','berline'),('Q3','suv'),('Q5','suv'),('Q7','suv')]),
]
assert len(brands) == 25
w('-- 25 brands common in Algeria')
w('insert into public.brands (name, slug, origin, sort_order) values')
w(',\n'.join(f'  ({q(n)}, {q(slug(n))}, {q(o)}, {i * 10})' for i, (n, o, _) in enumerate(brands)))
w('on conflict (slug) do update set name = excluded.name, origin = excluded.origin, sort_order = excluded.sort_order;')
w('')
w('-- Models (body_type pre-fills the add-vehicle wizard)')
w('insert into public.models (brand_id, name, slug, body_type)')
w('select b.id, m.name, m.slug, m.body_type from (values')
rows = []
for n, o, models in brands:
    for mn, bt in models:
        rows.append(f'  ({q(slug(n))}, {q(mn)}, {q(slug(mn))}, {q(bt)})')
w(',\n'.join(rows))
w(') as m(brand_slug, name, slug, body_type)')
w('join public.brands b on b.slug = m.brand_slug')
w('on conflict (brand_id, slug) do update set name = excluded.name, body_type = excluded.body_type;')
w('')

# ---------------- features ----------------
features = {
 'safety': [
  ('abs','ABS','نظام منع انغلاق المكابح ABS'),('esp','Contrôle de stabilité (ESP)','نظام التحكم في الثبات ESP'),
  ('airbags_front','Airbags frontaux','وسائد هوائية أمامية'),('airbags_side','Airbags latéraux','وسائد هوائية جانبية'),
  ('airbags_curtain','Airbags rideaux','وسائد هوائية ستائرية'),('isofix','Fixations ISOFIX','مثبتات مقاعد الأطفال ISOFIX'),
  ('hill_start_assist','Aide au démarrage en côte','مساعد الانطلاق على المنحدرات'),('aeb','Freinage d’urgence automatique','الكبح التلقائي في حالات الطوارئ'),
  ('lane_assist','Aide au maintien de voie','مساعد البقاء في المسار'),('blind_spot','Surveillance des angles morts','مراقبة النقاط العمياء'),
  ('tpms','Surveillance de la pression des pneus','مراقبة ضغط الإطارات'),('rear_camera','Caméra de recul','كاميرا الرجوع للخلف'),
  ('parking_sensors_rear','Radar de recul','حساسات ركن خلفية'),('parking_sensors_front','Radar avant','حساسات ركن أمامية'),
  ('camera_360','Caméra 360°','كاميرا 360 درجة'),
 ],
 'comfort': [
  ('ac_manual','Climatisation manuelle','مكيف هواء يدوي'),('climate_auto','Climatisation automatique','مكيف هواء أوتوماتيكي'),
  ('climate_dual','Climatisation bizone','مكيف هواء ثنائي المنطقة'),('cruise_control','Régulateur de vitesse','مثبت السرعة'),
  ('adaptive_cruise','Régulateur adaptatif','مثبت السرعة التكيفي'),('keyless','Accès sans clé','دخول بدون مفتاح'),
  ('push_start','Démarrage sans clé','تشغيل بزر'),('power_windows','Vitres électriques','نوافذ كهربائية'),
  ('electric_mirrors','Rétroviseurs électriques','مرايا كهربائية'),('heated_seats','Sièges chauffants','مقاعد مدفأة'),
  ('leather_seats','Sellerie cuir','مقاعد جلدية'),('electric_seats','Sièges électriques','مقاعد كهربائية'),
  ('sunroof','Toit ouvrant','فتحة سقف'),('panoramic_roof','Toit panoramique','سقف بانورامي'),
  ('rain_sensor','Capteur de pluie','حساس المطر'),('auto_headlights','Allumage automatique des feux','تشغيل تلقائي للأضواء'),
  ('electric_tailgate','Hayon électrique','باب خلفي كهربائي'),
 ],
 'multimedia': [
  ('touchscreen','Écran tactile','شاشة لمس'),('apple_carplay','Apple CarPlay','Apple CarPlay'),
  ('android_auto','Android Auto','Android Auto'),('bluetooth','Bluetooth','بلوتوث'),
  ('usb','Prises USB','منافذ USB'),('gps','Navigation GPS','نظام ملاحة GPS'),
  ('digital_cluster','Combiné d’instruments numérique','لوحة عدادات رقمية'),('premium_audio','Système audio premium','نظام صوتي فاخر'),
  ('wireless_charging','Recharge sans fil','شحن لاسلكي'),
 ],
 'exterior': [
  ('alloy_wheels','Jantes alliage','جنوط ألمنيوم'),('led_headlights','Phares LED','مصابيح أمامية LED'),
  ('fog_lights','Antibrouillards','أضواء الضباب'),('roof_rails','Barres de toit','قضبان السقف'),
  ('tinted_windows','Vitres teintées','زجاج داكن'),('tow_hook','Attelage','خطاف السحب'),
  ('metallic_paint','Peinture métallisée','طلاء معدني'),
 ],
}
w('-- Equipment checklist (FR / AR)')
w('insert into public.features (key, category, label_fr, label_ar, sort_order) values')
rows = []
for cat, items in features.items():
    for i, (k, fr, ar) in enumerate(items):
        rows.append(f'  ({q(k)}, {q(cat)}, {q(fr)}, {q(ar)}, {i * 10})')
w(',\n'.join(rows))
w('on conflict (key) do update set category = excluded.category, label_fr = excluded.label_fr, label_ar = excluded.label_ar, sort_order = excluded.sort_order;')
w('')

# ---------------- site settings ----------------
homepage = {
  'hero_headline_fr': 'Votre prochaine voiture est déjà chez nous.',
  'hero_headline_ar': 'سيارتك القادمة موجودة لدينا بالفعل.',
  'why_points': [
    {'title_fr': 'Stock vérifié', 'title_ar': 'مخزون تم فحصه',
     'body_fr': 'Chaque véhicule publié appartient au showroom et a été inspecté par l’équipe.',
     'body_ar': 'كل سيارة معروضة ملك للمعرض وقد فحصها فريقنا.'},
    {'title_fr': 'Prix transparent', 'title_ar': 'سعر واضح',
     'body_fr': 'Prix affiché en DA et en millions, ferme ou négociable, sans surprise.',
     'body_ar': 'السعر معروض بالدينار وبالملايين، ثابت أو قابل للتفاوض، دون مفاجآت.'},
    {'title_fr': 'Réponse rapide sur WhatsApp', 'title_ar': 'رد سريع عبر واتساب',
     'body_fr': 'Un message suffit : la référence du véhicule est déjà dans la conversation.',
     'body_ar': 'رسالة واحدة تكفي: مرجع السيارة مضمّن مسبقًا في المحادثة.'},
    {'title_fr': 'Essai sur demande', 'title_ar': 'تجربة قيادة عند الطلب',
     'body_fr': 'Choisissez un jour et un créneau, nous confirmons le rendez-vous.',
     'body_ar': 'اختر اليوم والفترة، ونؤكد لك الموعد.'},
  ],
  'faq': [],
}
w('-- Single settings row. Contact, address, hours and socials intentionally EMPTY.')
w('insert into public.site_settings (id, business_name, demo_mode, default_language, homepage)')
w(f"values (1, 'ALLIANCE AUTO 13', true, 'fr', {q(homepage)})")
w('on conflict (id) do update set demo_mode = excluded.demo_mode, homepage = excluded.homepage;')
w('')

# ---------------- demo vehicles ----------------
inspection = [
  {'label_fr': 'Contrôle visuel de la carrosserie', 'label_ar': 'فحص بصري للهيكل'},
  {'label_fr': 'Niveaux et fuites moteur', 'label_ar': 'مستويات السوائل وتسربات المحرك'},
  {'label_fr': 'Freins et pneumatiques', 'label_ar': 'المكابح والإطارات'},
  {'label_fr': 'Essai routier', 'label_ar': 'تجربة على الطريق'},
  {'label_fr': 'Concordance du kilométrage', 'label_ar': 'مطابقة عداد المسافات'},
]
# brand, model, version, year, condition, km, fuel, gearbox, power, engine, color, doors, seats, origin, first_hand, price, price_type, status, featured, features, desc_fr, desc_ar
V = [
 ('renault','clio','Evolution 1.5 dCi',2023,'used',32000,'diesel','manuelle',100,'1.5 dCi','Gris titanium',5,5,'local',True,3250000,'negotiable','available',False,
  ['abs','esp','airbags_front','airbags_side','ac_manual','cruise_control','power_windows','bluetooth','usb','touchscreen','rear_camera'],
  'Clio 5 diesel, première main, entretien suivi. Sobre et pratique en ville comme sur route.',
  'كليو 5 ديزل، اليد الأولى، صيانة منتظمة. اقتصادية وعملية في المدينة وعلى الطريق.'),
 ('dacia','sandero-stepway','Confort 1.0 TCe',2025,'new',0,'essence','manuelle',90,'1.0 TCe','Orange arizona',5,5,'local',None,3450000,'fixed','available',False,
  ['abs','esp','airbags_front','airbags_side','ac_manual','power_windows','bluetooth','usb','touchscreen','roof_rails'],
  'Sandero Stepway neuve, garde au sol relevée et barres de toit. Disponible immédiatement.',
  'ساندرو ستيبواي جديدة، خلوص أرضي مرتفع وقضبان سقف. متوفرة فورًا.'),
 ('peugeot','208','Allure 1.2 PureTech EAT8',2022,'used',41000,'essence','automatique',130,'1.2 PureTech','Blanc nacré',5,5,'import',True,3690000,'negotiable','available',False,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','climate_auto','cruise_control','keyless','push_start','touchscreen','apple_carplay','android_auto','digital_cluster','led_headlights','alloy_wheels'],
  '208 Allure boîte automatique EAT8, i-Cockpit 3D, état soigné.',
  '208 ألور بعلبة أوتوماتيكية EAT8، لوحة i-Cockpit ثلاثية الأبعاد، حالة ممتازة.'),
 ('volkswagen','golf','Life 2.0 TDI DSG',2021,'used',58000,'diesel','automatique',115,'2.0 TDI','Gris lune',5,5,'import',False,5400000,'negotiable','reserved',False,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','lane_assist','climate_auto','adaptive_cruise','touchscreen','apple_carplay','android_auto','digital_cluster','led_headlights','alloy_wheels','parking_sensors_rear'],
  'Golf 8 TDI DSG, Digital Cockpit, aides à la conduite complètes.',
  'غولف 8 TDI بعلبة DSG، لوحة عدادات رقمية ومساعدات قيادة كاملة.'),
 ('skoda','octavia','Style 2.0 TDI DSG',2022,'used',47000,'diesel','automatique',150,'2.0 TDI','Noir magic',5,5,'import',True,5850000,'negotiable','available',False,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','climate_dual','adaptive_cruise','keyless','touchscreen','apple_carplay','android_auto','gps','led_headlights','alloy_wheels','parking_sensors_rear','parking_sensors_front','electric_tailgate'],
  'Octavia Style, grand coffre, finition haute. Idéale pour la famille et les longs trajets.',
  'أوكتافيا ستايل، صندوق واسع وتجهيز عالٍ. مثالية للعائلة والرحلات الطويلة.'),
 ('fiat','tipo','City Life 1.6',2025,'new',0,'essence','manuelle',110,'1.6 E.torQ','Blanc gelato',4,5,'local',None,3380000,'fixed','available',False,
  ['abs','esp','airbags_front','ac_manual','power_windows','electric_mirrors','bluetooth','usb','touchscreen'],
  'Tipo berline neuve, coffre de 520 litres. Disponible en stock.',
  'تيبو سيدان جديدة، صندوق سعة 520 لترًا. متوفرة في المخزون.'),
 ('toyota','corolla','Dynamic 1.8 Hybrid',2021,'used',48000,'hybride','automatique',122,'1.8 Hybrid','Gris platine',4,5,'import',True,5950000,'negotiable','available',True,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','aeb','lane_assist','climate_auto','adaptive_cruise','keyless','push_start','rear_camera','touchscreen','apple_carplay','android_auto','led_headlights','alloy_wheels'],
  'Corolla hybride, consommation réduite en ville, historique d’entretien disponible.',
  'كورولا هجينة، استهلاك منخفض في المدينة، سجل الصيانة متوفر.'),
 ('hyundai','tucson','Creative 1.6 CRDi DCT',2022,'used',39000,'diesel','automatique',136,'1.6 CRDi','Bleu intense',5,5,'import',True,7850000,'negotiable','available',True,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','aeb','lane_assist','blind_spot','climate_dual','adaptive_cruise','keyless','push_start','heated_seats','panoramic_roof','rear_camera','touchscreen','apple_carplay','android_auto','gps','digital_cluster','wireless_charging','led_headlights','alloy_wheels','electric_tailgate'],
  'Tucson nouvelle génération, toit panoramique et boîte DCT. Très bien équipé.',
  'توسان الجيل الجديد، سقف بانورامي وعلبة DCT. تجهيز كامل.'),
 ('kia','picanto','Active 1.2',2020,'used',61000,'essence','manuelle',84,'1.2 MPi','Rouge',5,4,'local',False,2350000,'fixed','sold',False,
  ['abs','esp','airbags_front','ac_manual','power_windows','bluetooth','usb'],
  'Picanto compacte et économique, parfaite pour la ville.',
  'بيكانتو صغيرة واقتصادية، مثالية للمدينة.'),
 ('chery','tiggo-7-pro','Luxury 1.5 TGDI CVT',2025,'new',0,'essence','automatique',147,'1.5 TGDI','Gris argent',5,5,'local',None,4590000,'fixed','available',False,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','climate_auto','cruise_control','keyless','push_start','panoramic_roof','camera_360','touchscreen','apple_carplay','android_auto','digital_cluster','wireless_charging','led_headlights','alloy_wheels'],
  'Tiggo 7 Pro neuf, caméra 360° et double écran. Garantie constructeur.',
  'تيغو 7 برو جديدة، كاميرا 360 درجة وشاشتان. ضمان المصنع.'),
 ('geely','coolray','Sport 1.5 T DCT',2025,'new',0,'essence','automatique',177,'1.5 T','Blanc',5,5,'local',None,4290000,'fixed','available',False,
  ['abs','esp','airbags_front','airbags_side','climate_auto','cruise_control','keyless','push_start','sunroof','rear_camera','touchscreen','apple_carplay','android_auto','led_headlights','alloy_wheels'],
  'Coolray Sport neuf, moteur turbo 177 ch et boîte double embrayage.',
  'كولراي سبورت جديدة، محرك توربو 177 حصانًا وعلبة مزدوجة القابض.'),
 ('mercedes-benz','glc','220 d 4MATIC AMG Line',2024,'new',0,'diesel','automatique',197,'2.0 d','Noir obsidienne',5,5,'import',None,None,'on_request','available',True,
  ['abs','esp','airbags_front','airbags_side','airbags_curtain','aeb','lane_assist','blind_spot','climate_dual','adaptive_cruise','keyless','push_start','leather_seats','electric_seats','heated_seats','panoramic_roof','camera_360','touchscreen','apple_carplay','android_auto','gps','digital_cluster','premium_audio','wireless_charging','led_headlights','alloy_wheels','electric_tailgate'],
  'GLC 220 d AMG Line, transmission intégrale 4MATIC. Prix et disponibilité sur demande.',
  'GLC 220 d بتجهيز AMG Line ودفع رباعي 4MATIC. السعر والتوفر عند الطلب.'),
]
assert len(V) == 12

body_by_model = {}
for n, o, models in brands:
    for mn, bt in models:
        body_by_model[(slug(n), slug(mn))] = bt

w('-- 12 DEMO vehicles (is_demo = true). Visible only while site_settings.demo_mode is on.')
w('-- Photos are neutral SVG placeholders served by the app (/demo/*.svg), never presented as real stock.')
w('-- Created as draft → photos added → status set (the publication rule needs ≥ 4 photos + a cover).')
w('do $$')
w('declare')
w('  v_id uuid;')
w('begin')
w('  if exists (select 1 from public.vehicles where is_demo) then')
w("    raise notice 'demo vehicles already present, skipping';")
w('    return;')
w('  end if;')
for i, r in enumerate(V):
    (b, m, ver, yr, cond, km, fuel, tr, hp, eng, col, doors, seats, orig, fh, price, pt, status, feat, feats, dfr, dar) = r
    bt = body_by_model[(b, m)]
    w('')
    w(f'  -- {i + 1:02d}. {b} {m} {ver} {yr}')
    w('  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,')
    w('    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,')
    w('    description_fr, description_ar, inspection_points, is_demo)')
    w(f"  select b.id, m.id, {q(ver)}, {yr}, {q(cond)}, {q(km)}, {q(fuel)}, {q(tr)}, {q(bt)},")
    w(f"    {hp}, {q(eng)}, {q(col)}, {doors}, {seats}, {q(orig)}, {q(fh)}, {q(price)}, {q(pt)}, 'draft', {q(feat)},")
    w(f"    {q(dfr)}, {q(dar)}, {q(inspection if cond == 'used' else inspection[:3])}, true")
    w(f"  from public.brands b join public.models m on m.brand_id = b.id and m.slug = {q(m)}")
    w(f"  where b.slug = {q(b)}")
    w('  returning id into v_id;')
    w('')
    w('  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values')
    angles = [('front', 'Vue avant trois-quarts', 'منظر أمامي جانبي'), ('side', 'Profil', 'منظر جانبي'),
              ('rear', 'Vue arrière trois-quarts', 'منظر خلفي جانبي'), ('interior', 'Habitacle', 'المقصورة الداخلية'),
              ('dashboard', 'Poste de conduite', 'لوحة القيادة'), ('wheel', 'Jante', 'الجنط')]
    w(',\n'.join(
        f"    (v_id, '/demo/{a}.svg', 1600, 1200, {j}, {q(j == 0)}, {q('Photo démo — ' + afr)}, {q('صورة تجريبية — ' + aar)})"
        for j, (a, afr, aar) in enumerate(angles)) + ';')
    w('')
    if feat:
        w("  insert into public.vehicle_videos (vehicle_id, kind, url, thumbnail_path, sort_order)")
        w("  values (v_id, 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', 0);")
        w('')
    w('  insert into public.vehicle_features (vehicle_id, feature_id)')
    w(f"  select v_id, f.id from public.features f where f.key = any ({q('{' + ','.join(feats) + '}')}::text[]);")
    w('')
    if status == 'sold':
        w("  update public.vehicles set status = 'sold', sold_at = now() - interval '5 days' where id = v_id;")
    else:
        w(f"  update public.vehicles set status = {q(status)} where id = v_id;")
w('end;')
w('$$;')
w('')

# ---------------- social content ----------------
w('-- 3 DEMO social_content rows (placeholder URL, flagged is_demo)')
w('insert into public.social_content (platform, url, thumbnail_path, title, vehicle_id, is_featured, sort_order, is_demo)')
w("select 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', x.title, v.id, true, x.ord, true")
w('from (values')
w("  ('Vidéo démo — Hyundai Tucson', 'tucson', 1),")
w("  ('Vidéo démo — Toyota Corolla', 'corolla', 2),")
w("  ('Vidéo démo — Mercedes-Benz GLC', 'glc', 3)")
w(') as x(title, model_slug, ord)')
w('join public.models m on m.slug = x.model_slug')
w('join public.vehicles v on v.model_id = m.id and v.is_demo')
w('where not exists (select 1 from public.social_content s where s.is_demo);')
w('')
w('-- 0 testimonials (only real, consented testimonials entered in the admin)')

open(out_path, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print('written', len(L), 'lines')
