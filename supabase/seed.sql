-- =============================================================================
-- ALLIANCE AUTO 13 — seed (generated). Reference data + clearly flagged demo data.
-- Runs after migrations on `supabase db reset`. Idempotent (on conflict).
-- Contact fields of site_settings stay EMPTY: zero invented business data.
-- =============================================================================

-- 58 wilayas
insert into public.wilayas (code, name_fr, name_ar) values
  ('01', 'Adrar', 'أدرار'),
  ('02', 'Chlef', 'الشلف'),
  ('03', 'Laghouat', 'الأغواط'),
  ('04', 'Oum El Bouaghi', 'أم البواقي'),
  ('05', 'Batna', 'باتنة'),
  ('06', 'Béjaïa', 'بجاية'),
  ('07', 'Biskra', 'بسكرة'),
  ('08', 'Béchar', 'بشار'),
  ('09', 'Blida', 'البليدة'),
  ('10', 'Bouira', 'البويرة'),
  ('11', 'Tamanrasset', 'تمنراست'),
  ('12', 'Tébessa', 'تبسة'),
  ('13', 'Tlemcen', 'تلمسان'),
  ('14', 'Tiaret', 'تيارت'),
  ('15', 'Tizi Ouzou', 'تيزي وزو'),
  ('16', 'Alger', 'الجزائر'),
  ('17', 'Djelfa', 'الجلفة'),
  ('18', 'Jijel', 'جيجل'),
  ('19', 'Sétif', 'سطيف'),
  ('20', 'Saïda', 'سعيدة'),
  ('21', 'Skikda', 'سكيكدة'),
  ('22', 'Sidi Bel Abbès', 'سيدي بلعباس'),
  ('23', 'Annaba', 'عنابة'),
  ('24', 'Guelma', 'قالمة'),
  ('25', 'Constantine', 'قسنطينة'),
  ('26', 'Médéa', 'المدية'),
  ('27', 'Mostaganem', 'مستغانم'),
  ('28', 'M''Sila', 'المسيلة'),
  ('29', 'Mascara', 'معسكر'),
  ('30', 'Ouargla', 'ورقلة'),
  ('31', 'Oran', 'وهران'),
  ('32', 'El Bayadh', 'البيض'),
  ('33', 'Illizi', 'إليزي'),
  ('34', 'Bordj Bou Arréridj', 'برج بوعريريج'),
  ('35', 'Boumerdès', 'بومرداس'),
  ('36', 'El Tarf', 'الطارف'),
  ('37', 'Tindouf', 'تندوف'),
  ('38', 'Tissemsilt', 'تيسمسيلت'),
  ('39', 'El Oued', 'الوادي'),
  ('40', 'Khenchela', 'خنشلة'),
  ('41', 'Souk Ahras', 'سوق أهراس'),
  ('42', 'Tipaza', 'تيبازة'),
  ('43', 'Mila', 'ميلة'),
  ('44', 'Aïn Defla', 'عين الدفلى'),
  ('45', 'Naâma', 'النعامة'),
  ('46', 'Aïn Témouchent', 'عين تموشنت'),
  ('47', 'Ghardaïa', 'غرداية'),
  ('48', 'Relizane', 'غليزان'),
  ('49', 'Timimoun', 'تيميمون'),
  ('50', 'Bordj Badji Mokhtar', 'برج باجي مختار'),
  ('51', 'Ouled Djellal', 'أولاد جلال'),
  ('52', 'Béni Abbès', 'بني عباس'),
  ('53', 'In Salah', 'عين صالح'),
  ('54', 'In Guezzam', 'عين قزام'),
  ('55', 'Touggourt', 'تقرت'),
  ('56', 'Djanet', 'جانت'),
  ('57', 'El M''Ghair', 'المغير'),
  ('58', 'El Meniaa', 'المنيعة')
on conflict (code) do update set name_fr = excluded.name_fr, name_ar = excluded.name_ar;

-- 25 brands common in Algeria
insert into public.brands (name, slug, origin, sort_order) values
  ('Renault', 'renault', 'europe', 0),
  ('Dacia', 'dacia', 'europe', 10),
  ('Peugeot', 'peugeot', 'europe', 20),
  ('Citroën', 'citroen', 'europe', 30),
  ('Volkswagen', 'volkswagen', 'europe', 40),
  ('Seat', 'seat', 'europe', 50),
  ('Skoda', 'skoda', 'europe', 60),
  ('Fiat', 'fiat', 'europe', 70),
  ('Toyota', 'toyota', 'asia', 80),
  ('Hyundai', 'hyundai', 'asia', 90),
  ('Kia', 'kia', 'asia', 100),
  ('Suzuki', 'suzuki', 'asia', 110),
  ('Nissan', 'nissan', 'asia', 120),
  ('Chery', 'chery', 'asia', 130),
  ('Geely', 'geely', 'asia', 140),
  ('MG', 'mg', 'asia', 150),
  ('BYD', 'byd', 'asia', 160),
  ('Jetour', 'jetour', 'asia', 170),
  ('Haval', 'haval', 'asia', 180),
  ('Ford', 'ford', 'america', 190),
  ('Jeep', 'jeep', 'america', 200),
  ('Chevrolet', 'chevrolet', 'america', 210),
  ('Mercedes-Benz', 'mercedes-benz', 'europe', 220),
  ('BMW', 'bmw', 'europe', 230),
  ('Audi', 'audi', 'europe', 240)
on conflict (slug) do update set name = excluded.name, origin = excluded.origin, sort_order = excluded.sort_order;

-- Models (body_type pre-fills the add-vehicle wizard)
insert into public.models (brand_id, name, slug, body_type)
select b.id, m.name, m.slug, m.body_type from (values
  ('renault', 'Clio', 'clio', 'citadine'),
  ('renault', 'Symbol', 'symbol', 'berline'),
  ('renault', 'Megane', 'megane', 'compacte'),
  ('renault', 'Captur', 'captur', 'suv'),
  ('renault', 'Austral', 'austral', 'suv'),
  ('renault', 'Kangoo', 'kangoo', 'utilitaire'),
  ('renault', 'Master', 'master', 'utilitaire'),
  ('dacia', 'Logan', 'logan', 'berline'),
  ('dacia', 'Sandero', 'sandero', 'citadine'),
  ('dacia', 'Sandero Stepway', 'sandero-stepway', 'citadine'),
  ('dacia', 'Duster', 'duster', 'suv'),
  ('dacia', 'Jogger', 'jogger', 'monospace'),
  ('dacia', 'Dokker', 'dokker', 'utilitaire'),
  ('peugeot', '208', '208', 'citadine'),
  ('peugeot', '2008', '2008', 'suv'),
  ('peugeot', '301', '301', 'berline'),
  ('peugeot', '308', '308', 'compacte'),
  ('peugeot', '3008', '3008', 'suv'),
  ('peugeot', '5008', '5008', 'suv'),
  ('peugeot', 'Partner', 'partner', 'utilitaire'),
  ('peugeot', 'Landtrek', 'landtrek', 'pickup'),
  ('citroen', 'C3', 'c3', 'citadine'),
  ('citroen', 'C3 Aircross', 'c3-aircross', 'suv'),
  ('citroen', 'C4', 'c4', 'compacte'),
  ('citroen', 'C-Elysée', 'c-elysee', 'berline'),
  ('citroen', 'C5 Aircross', 'c5-aircross', 'suv'),
  ('citroen', 'Berlingo', 'berlingo', 'utilitaire'),
  ('volkswagen', 'Polo', 'polo', 'citadine'),
  ('volkswagen', 'Golf', 'golf', 'compacte'),
  ('volkswagen', 'Jetta', 'jetta', 'berline'),
  ('volkswagen', 'Passat', 'passat', 'berline'),
  ('volkswagen', 'T-Roc', 't-roc', 'suv'),
  ('volkswagen', 'Tiguan', 'tiguan', 'suv'),
  ('volkswagen', 'Touareg', 'touareg', 'suv'),
  ('volkswagen', 'Caddy', 'caddy', 'utilitaire'),
  ('volkswagen', 'Amarok', 'amarok', 'pickup'),
  ('seat', 'Ibiza', 'ibiza', 'citadine'),
  ('seat', 'Leon', 'leon', 'compacte'),
  ('seat', 'Arona', 'arona', 'suv'),
  ('seat', 'Ateca', 'ateca', 'suv'),
  ('skoda', 'Fabia', 'fabia', 'citadine'),
  ('skoda', 'Scala', 'scala', 'compacte'),
  ('skoda', 'Octavia', 'octavia', 'berline'),
  ('skoda', 'Kamiq', 'kamiq', 'suv'),
  ('skoda', 'Karoq', 'karoq', 'suv'),
  ('skoda', 'Kodiaq', 'kodiaq', 'suv'),
  ('fiat', '500', '500', 'citadine'),
  ('fiat', 'Tipo', 'tipo', 'berline'),
  ('fiat', 'Doblo', 'doblo', 'utilitaire'),
  ('fiat', 'Fiorino', 'fiorino', 'utilitaire'),
  ('fiat', 'Scudo', 'scudo', 'utilitaire'),
  ('toyota', 'Yaris', 'yaris', 'citadine'),
  ('toyota', 'Corolla', 'corolla', 'berline'),
  ('toyota', 'C-HR', 'c-hr', 'suv'),
  ('toyota', 'RAV4', 'rav4', 'suv'),
  ('toyota', 'Land Cruiser Prado', 'land-cruiser-prado', 'suv'),
  ('toyota', 'Hilux', 'hilux', 'pickup'),
  ('toyota', 'Hiace', 'hiace', 'utilitaire'),
  ('hyundai', 'i10', 'i10', 'citadine'),
  ('hyundai', 'i20', 'i20', 'citadine'),
  ('hyundai', 'Accent', 'accent', 'berline'),
  ('hyundai', 'Elantra', 'elantra', 'berline'),
  ('hyundai', 'Creta', 'creta', 'suv'),
  ('hyundai', 'Tucson', 'tucson', 'suv'),
  ('hyundai', 'Santa Fe', 'santa-fe', 'suv'),
  ('kia', 'Picanto', 'picanto', 'citadine'),
  ('kia', 'Rio', 'rio', 'citadine'),
  ('kia', 'Cerato', 'cerato', 'berline'),
  ('kia', 'Seltos', 'seltos', 'suv'),
  ('kia', 'Sportage', 'sportage', 'suv'),
  ('kia', 'Sorento', 'sorento', 'suv'),
  ('suzuki', 'Alto', 'alto', 'citadine'),
  ('suzuki', 'Celerio', 'celerio', 'citadine'),
  ('suzuki', 'Swift', 'swift', 'citadine'),
  ('suzuki', 'Dzire', 'dzire', 'berline'),
  ('suzuki', 'Vitara', 'vitara', 'suv'),
  ('suzuki', 'Jimny', 'jimny', 'suv'),
  ('nissan', 'Micra', 'micra', 'citadine'),
  ('nissan', 'Sunny', 'sunny', 'berline'),
  ('nissan', 'Juke', 'juke', 'suv'),
  ('nissan', 'Qashqai', 'qashqai', 'suv'),
  ('nissan', 'X-Trail', 'x-trail', 'suv'),
  ('nissan', 'Navara', 'navara', 'pickup'),
  ('chery', 'Arrizo 5', 'arrizo-5', 'berline'),
  ('chery', 'Tiggo 2 Pro', 'tiggo-2-pro', 'suv'),
  ('chery', 'Tiggo 4 Pro', 'tiggo-4-pro', 'suv'),
  ('chery', 'Tiggo 7 Pro', 'tiggo-7-pro', 'suv'),
  ('chery', 'Tiggo 8 Pro', 'tiggo-8-pro', 'suv'),
  ('geely', 'Emgrand', 'emgrand', 'berline'),
  ('geely', 'Coolray', 'coolray', 'suv'),
  ('geely', 'Atlas', 'atlas', 'suv'),
  ('geely', 'Tugella', 'tugella', 'suv'),
  ('mg', 'MG3', 'mg3', 'citadine'),
  ('mg', 'MG5', 'mg5', 'berline'),
  ('mg', 'ZS', 'zs', 'suv'),
  ('mg', 'HS', 'hs', 'suv'),
  ('mg', 'RX5', 'rx5', 'suv'),
  ('byd', 'Dolphin', 'dolphin', 'compacte'),
  ('byd', 'Seal', 'seal', 'berline'),
  ('byd', 'Han', 'han', 'berline'),
  ('byd', 'Atto 3', 'atto-3', 'suv'),
  ('byd', 'Song Plus', 'song-plus', 'suv'),
  ('jetour', 'Dashing', 'dashing', 'suv'),
  ('jetour', 'X70', 'x70', 'suv'),
  ('jetour', 'T2', 't2', 'suv'),
  ('haval', 'Jolion', 'jolion', 'suv'),
  ('haval', 'H6', 'h6', 'suv'),
  ('haval', 'H9', 'h9', 'suv'),
  ('ford', 'Fiesta', 'fiesta', 'citadine'),
  ('ford', 'Focus', 'focus', 'compacte'),
  ('ford', 'Kuga', 'kuga', 'suv'),
  ('ford', 'Ranger', 'ranger', 'pickup'),
  ('ford', 'Transit', 'transit', 'utilitaire'),
  ('jeep', 'Renegade', 'renegade', 'suv'),
  ('jeep', 'Compass', 'compass', 'suv'),
  ('jeep', 'Grand Cherokee', 'grand-cherokee', 'suv'),
  ('jeep', 'Wrangler', 'wrangler', 'suv'),
  ('chevrolet', 'Spark', 'spark', 'citadine'),
  ('chevrolet', 'Aveo', 'aveo', 'berline'),
  ('chevrolet', 'Cruze', 'cruze', 'berline'),
  ('chevrolet', 'Captiva', 'captiva', 'suv'),
  ('mercedes-benz', 'Classe A', 'classe-a', 'compacte'),
  ('mercedes-benz', 'Classe C', 'classe-c', 'berline'),
  ('mercedes-benz', 'Classe E', 'classe-e', 'berline'),
  ('mercedes-benz', 'GLA', 'gla', 'suv'),
  ('mercedes-benz', 'GLC', 'glc', 'suv'),
  ('mercedes-benz', 'GLE', 'gle', 'suv'),
  ('mercedes-benz', 'Vito', 'vito', 'utilitaire'),
  ('mercedes-benz', 'Sprinter', 'sprinter', 'utilitaire'),
  ('bmw', 'Série 1', 'serie-1', 'compacte'),
  ('bmw', 'Série 3', 'serie-3', 'berline'),
  ('bmw', 'Série 5', 'serie-5', 'berline'),
  ('bmw', 'X1', 'x1', 'suv'),
  ('bmw', 'X3', 'x3', 'suv'),
  ('bmw', 'X5', 'x5', 'suv'),
  ('audi', 'A3', 'a3', 'compacte'),
  ('audi', 'A4', 'a4', 'berline'),
  ('audi', 'A6', 'a6', 'berline'),
  ('audi', 'Q3', 'q3', 'suv'),
  ('audi', 'Q5', 'q5', 'suv'),
  ('audi', 'Q7', 'q7', 'suv')
) as m(brand_slug, name, slug, body_type)
join public.brands b on b.slug = m.brand_slug
on conflict (brand_id, slug) do update set name = excluded.name, body_type = excluded.body_type;

-- Equipment checklist (FR / AR)
insert into public.features (key, category, label_fr, label_ar, sort_order) values
  ('abs', 'safety', 'ABS', 'نظام منع انغلاق المكابح ABS', 0),
  ('esp', 'safety', 'Contrôle de stabilité (ESP)', 'نظام التحكم في الثبات ESP', 10),
  ('airbags_front', 'safety', 'Airbags frontaux', 'وسائد هوائية أمامية', 20),
  ('airbags_side', 'safety', 'Airbags latéraux', 'وسائد هوائية جانبية', 30),
  ('airbags_curtain', 'safety', 'Airbags rideaux', 'وسائد هوائية ستائرية', 40),
  ('isofix', 'safety', 'Fixations ISOFIX', 'مثبتات مقاعد الأطفال ISOFIX', 50),
  ('hill_start_assist', 'safety', 'Aide au démarrage en côte', 'مساعد الانطلاق على المنحدرات', 60),
  ('aeb', 'safety', 'Freinage d’urgence automatique', 'الكبح التلقائي في حالات الطوارئ', 70),
  ('lane_assist', 'safety', 'Aide au maintien de voie', 'مساعد البقاء في المسار', 80),
  ('blind_spot', 'safety', 'Surveillance des angles morts', 'مراقبة النقاط العمياء', 90),
  ('tpms', 'safety', 'Surveillance de la pression des pneus', 'مراقبة ضغط الإطارات', 100),
  ('rear_camera', 'safety', 'Caméra de recul', 'كاميرا الرجوع للخلف', 110),
  ('parking_sensors_rear', 'safety', 'Radar de recul', 'حساسات ركن خلفية', 120),
  ('parking_sensors_front', 'safety', 'Radar avant', 'حساسات ركن أمامية', 130),
  ('camera_360', 'safety', 'Caméra 360°', 'كاميرا 360 درجة', 140),
  ('ac_manual', 'comfort', 'Climatisation manuelle', 'مكيف هواء يدوي', 0),
  ('climate_auto', 'comfort', 'Climatisation automatique', 'مكيف هواء أوتوماتيكي', 10),
  ('climate_dual', 'comfort', 'Climatisation bizone', 'مكيف هواء ثنائي المنطقة', 20),
  ('cruise_control', 'comfort', 'Régulateur de vitesse', 'مثبت السرعة', 30),
  ('adaptive_cruise', 'comfort', 'Régulateur adaptatif', 'مثبت السرعة التكيفي', 40),
  ('keyless', 'comfort', 'Accès sans clé', 'دخول بدون مفتاح', 50),
  ('push_start', 'comfort', 'Démarrage sans clé', 'تشغيل بزر', 60),
  ('power_windows', 'comfort', 'Vitres électriques', 'نوافذ كهربائية', 70),
  ('electric_mirrors', 'comfort', 'Rétroviseurs électriques', 'مرايا كهربائية', 80),
  ('heated_seats', 'comfort', 'Sièges chauffants', 'مقاعد مدفأة', 90),
  ('leather_seats', 'comfort', 'Sellerie cuir', 'مقاعد جلدية', 100),
  ('electric_seats', 'comfort', 'Sièges électriques', 'مقاعد كهربائية', 110),
  ('sunroof', 'comfort', 'Toit ouvrant', 'فتحة سقف', 120),
  ('panoramic_roof', 'comfort', 'Toit panoramique', 'سقف بانورامي', 130),
  ('rain_sensor', 'comfort', 'Capteur de pluie', 'حساس المطر', 140),
  ('auto_headlights', 'comfort', 'Allumage automatique des feux', 'تشغيل تلقائي للأضواء', 150),
  ('electric_tailgate', 'comfort', 'Hayon électrique', 'باب خلفي كهربائي', 160),
  ('touchscreen', 'multimedia', 'Écran tactile', 'شاشة لمس', 0),
  ('apple_carplay', 'multimedia', 'Apple CarPlay', 'Apple CarPlay', 10),
  ('android_auto', 'multimedia', 'Android Auto', 'Android Auto', 20),
  ('bluetooth', 'multimedia', 'Bluetooth', 'بلوتوث', 30),
  ('usb', 'multimedia', 'Prises USB', 'منافذ USB', 40),
  ('gps', 'multimedia', 'Navigation GPS', 'نظام ملاحة GPS', 50),
  ('digital_cluster', 'multimedia', 'Combiné d’instruments numérique', 'لوحة عدادات رقمية', 60),
  ('premium_audio', 'multimedia', 'Système audio premium', 'نظام صوتي فاخر', 70),
  ('wireless_charging', 'multimedia', 'Recharge sans fil', 'شحن لاسلكي', 80),
  ('alloy_wheels', 'exterior', 'Jantes alliage', 'جنوط ألمنيوم', 0),
  ('led_headlights', 'exterior', 'Phares LED', 'مصابيح أمامية LED', 10),
  ('fog_lights', 'exterior', 'Antibrouillards', 'أضواء الضباب', 20),
  ('roof_rails', 'exterior', 'Barres de toit', 'قضبان السقف', 30),
  ('tinted_windows', 'exterior', 'Vitres teintées', 'زجاج داكن', 40),
  ('tow_hook', 'exterior', 'Attelage', 'خطاف السحب', 50),
  ('metallic_paint', 'exterior', 'Peinture métallisée', 'طلاء معدني', 60)
on conflict (key) do update set category = excluded.category, label_fr = excluded.label_fr, label_ar = excluded.label_ar, sort_order = excluded.sort_order;

-- Single settings row. Contact, address, hours and socials intentionally EMPTY.
insert into public.site_settings (id, business_name, demo_mode, default_language, homepage)
values (1, 'ALLIANCE AUTO 13', true, 'fr', '{"hero_headline_fr": "Votre prochaine voiture est déjà chez nous.", "hero_headline_ar": "سيارتك القادمة موجودة لدينا بالفعل.", "why_points": [{"title_fr": "Stock vérifié", "title_ar": "مخزون تم فحصه", "body_fr": "Chaque véhicule publié appartient au showroom et a été inspecté par l’équipe.", "body_ar": "كل سيارة معروضة ملك للمعرض وقد فحصها فريقنا."}, {"title_fr": "Prix transparent", "title_ar": "سعر واضح", "body_fr": "Prix affiché en DA et en millions, ferme ou négociable, sans surprise.", "body_ar": "السعر معروض بالدينار وبالملايين، ثابت أو قابل للتفاوض، دون مفاجآت."}, {"title_fr": "Réponse rapide sur WhatsApp", "title_ar": "رد سريع عبر واتساب", "body_fr": "Un message suffit : la référence du véhicule est déjà dans la conversation.", "body_ar": "رسالة واحدة تكفي: مرجع السيارة مضمّن مسبقًا في المحادثة."}, {"title_fr": "Essai sur demande", "title_ar": "تجربة قيادة عند الطلب", "body_fr": "Choisissez un jour et un créneau, nous confirmons le rendez-vous.", "body_ar": "اختر اليوم والفترة، ونؤكد لك الموعد."}], "faq": []}'::jsonb)
on conflict (id) do update set demo_mode = excluded.demo_mode, homepage = excluded.homepage;

-- 12 DEMO vehicles (is_demo = true). Visible only while site_settings.demo_mode is on.
-- Photos are neutral SVG placeholders served by the app (/demo/*.svg), never presented as real stock.
-- Created as draft → photos added → status set (the publication rule needs ≥ 4 photos + a cover).
do $$
declare
  v_id uuid;
begin
  if exists (select 1 from public.vehicles where is_demo) then
    raise notice 'demo vehicles already present, skipping';
    return;
  end if;

  -- 01. renault clio Evolution 1.5 dCi 2023
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Evolution 1.5 dCi', 2023, 'used', 32000, 'diesel', 'manuelle', 'citadine',
    100, '1.5 dCi', 'Gris titanium', 5, 5, 'local', true, 3250000, 'negotiable', 'draft', false,
    'Clio 5 diesel, première main, entretien suivi. Sobre et pratique en ville comme sur route.', 'كليو 5 ديزل، اليد الأولى، صيانة منتظمة. اقتصادية وعملية في المدينة وعلى الطريق.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'clio'
  where b.slug = 'renault'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,ac_manual,cruise_control,power_windows,bluetooth,usb,touchscreen,rear_camera}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 02. dacia sandero-stepway Confort 1.0 TCe 2025
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Confort 1.0 TCe', 2025, 'new', 0, 'essence', 'manuelle', 'citadine',
    90, '1.0 TCe', 'Orange arizona', 5, 5, 'local', null, 3450000, 'fixed', 'draft', false,
    'Sandero Stepway neuve, garde au sol relevée et barres de toit. Disponible immédiatement.', 'ساندرو ستيبواي جديدة، خلوص أرضي مرتفع وقضبان سقف. متوفرة فورًا.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'sandero-stepway'
  where b.slug = 'dacia'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,ac_manual,power_windows,bluetooth,usb,touchscreen,roof_rails}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 03. peugeot 208 Allure 1.2 PureTech EAT8 2022
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Allure 1.2 PureTech EAT8', 2022, 'used', 41000, 'essence', 'automatique', 'citadine',
    130, '1.2 PureTech', 'Blanc nacré', 5, 5, 'import', true, 3690000, 'negotiable', 'draft', false,
    '208 Allure boîte automatique EAT8, i-Cockpit 3D, état soigné.', '208 ألور بعلبة أوتوماتيكية EAT8، لوحة i-Cockpit ثلاثية الأبعاد، حالة ممتازة.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = '208'
  where b.slug = 'peugeot'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,climate_auto,cruise_control,keyless,push_start,touchscreen,apple_carplay,android_auto,digital_cluster,led_headlights,alloy_wheels}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 04. volkswagen golf Life 2.0 TDI DSG 2021
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Life 2.0 TDI DSG', 2021, 'used', 58000, 'diesel', 'automatique', 'compacte',
    115, '2.0 TDI', 'Gris lune', 5, 5, 'import', false, 5400000, 'negotiable', 'draft', false,
    'Golf 8 TDI DSG, Digital Cockpit, aides à la conduite complètes.', 'غولف 8 TDI بعلبة DSG، لوحة عدادات رقمية ومساعدات قيادة كاملة.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'golf'
  where b.slug = 'volkswagen'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,lane_assist,climate_auto,adaptive_cruise,touchscreen,apple_carplay,android_auto,digital_cluster,led_headlights,alloy_wheels,parking_sensors_rear}'::text[]);

  update public.vehicles set status = 'reserved' where id = v_id;

  -- 05. skoda octavia Style 2.0 TDI DSG 2022
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Style 2.0 TDI DSG', 2022, 'used', 47000, 'diesel', 'automatique', 'berline',
    150, '2.0 TDI', 'Noir magic', 5, 5, 'import', true, 5850000, 'negotiable', 'draft', false,
    'Octavia Style, grand coffre, finition haute. Idéale pour la famille et les longs trajets.', 'أوكتافيا ستايل، صندوق واسع وتجهيز عالٍ. مثالية للعائلة والرحلات الطويلة.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'octavia'
  where b.slug = 'skoda'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,climate_dual,adaptive_cruise,keyless,touchscreen,apple_carplay,android_auto,gps,led_headlights,alloy_wheels,parking_sensors_rear,parking_sensors_front,electric_tailgate}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 06. fiat tipo City Life 1.6 2025
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'City Life 1.6', 2025, 'new', 0, 'essence', 'manuelle', 'berline',
    110, '1.6 E.torQ', 'Blanc gelato', 4, 5, 'local', null, 3380000, 'fixed', 'draft', false,
    'Tipo berline neuve, coffre de 520 litres. Disponible en stock.', 'تيبو سيدان جديدة، صندوق سعة 520 لترًا. متوفرة في المخزون.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'tipo'
  where b.slug = 'fiat'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,ac_manual,power_windows,electric_mirrors,bluetooth,usb,touchscreen}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 07. toyota corolla Dynamic 1.8 Hybrid 2021
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Dynamic 1.8 Hybrid', 2021, 'used', 48000, 'hybride', 'automatique', 'berline',
    122, '1.8 Hybrid', 'Gris platine', 4, 5, 'import', true, 5950000, 'negotiable', 'draft', true,
    'Corolla hybride, consommation réduite en ville, historique d’entretien disponible.', 'كورولا هجينة، استهلاك منخفض في المدينة، سجل الصيانة متوفر.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'corolla'
  where b.slug = 'toyota'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_videos (vehicle_id, kind, url, thumbnail_path, sort_order)
  values (v_id, 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', 0);

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,aeb,lane_assist,climate_auto,adaptive_cruise,keyless,push_start,rear_camera,touchscreen,apple_carplay,android_auto,led_headlights,alloy_wheels}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 08. hyundai tucson Creative 1.6 CRDi DCT 2022
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Creative 1.6 CRDi DCT', 2022, 'used', 39000, 'diesel', 'automatique', 'suv',
    136, '1.6 CRDi', 'Bleu intense', 5, 5, 'import', true, 7850000, 'negotiable', 'draft', true,
    'Tucson nouvelle génération, toit panoramique et boîte DCT. Très bien équipé.', 'توسان الجيل الجديد، سقف بانورامي وعلبة DCT. تجهيز كامل.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'tucson'
  where b.slug = 'hyundai'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_videos (vehicle_id, kind, url, thumbnail_path, sort_order)
  values (v_id, 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', 0);

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,aeb,lane_assist,blind_spot,climate_dual,adaptive_cruise,keyless,push_start,heated_seats,panoramic_roof,rear_camera,touchscreen,apple_carplay,android_auto,gps,digital_cluster,wireless_charging,led_headlights,alloy_wheels,electric_tailgate}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 09. kia picanto Active 1.2 2020
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Active 1.2', 2020, 'used', 61000, 'essence', 'manuelle', 'citadine',
    84, '1.2 MPi', 'Rouge', 5, 4, 'local', false, 2350000, 'fixed', 'draft', false,
    'Picanto compacte et économique, parfaite pour la ville.', 'بيكانتو صغيرة واقتصادية، مثالية للمدينة.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}, {"label_fr": "Essai routier", "label_ar": "تجربة على الطريق"}, {"label_fr": "Concordance du kilométrage", "label_ar": "مطابقة عداد المسافات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'picanto'
  where b.slug = 'kia'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,ac_manual,power_windows,bluetooth,usb}'::text[]);

  update public.vehicles set status = 'sold', sold_at = now() - interval '5 days' where id = v_id;

  -- 10. chery tiggo-7-pro Luxury 1.5 TGDI CVT 2025
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Luxury 1.5 TGDI CVT', 2025, 'new', 0, 'essence', 'automatique', 'suv',
    147, '1.5 TGDI', 'Gris argent', 5, 5, 'local', null, 4590000, 'fixed', 'draft', false,
    'Tiggo 7 Pro neuf, caméra 360° et double écran. Garantie constructeur.', 'تيغو 7 برو جديدة، كاميرا 360 درجة وشاشتان. ضمان المصنع.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'tiggo-7-pro'
  where b.slug = 'chery'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,climate_auto,cruise_control,keyless,push_start,panoramic_roof,camera_360,touchscreen,apple_carplay,android_auto,digital_cluster,wireless_charging,led_headlights,alloy_wheels}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 11. geely coolray Sport 1.5 T DCT 2025
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, 'Sport 1.5 T DCT', 2025, 'new', 0, 'essence', 'automatique', 'suv',
    177, '1.5 T', 'Blanc', 5, 5, 'local', null, 4290000, 'fixed', 'draft', false,
    'Coolray Sport neuf, moteur turbo 177 ch et boîte double embrayage.', 'كولراي سبورت جديدة، محرك توربو 177 حصانًا وعلبة مزدوجة القابض.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'coolray'
  where b.slug = 'geely'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,climate_auto,cruise_control,keyless,push_start,sunroof,rear_camera,touchscreen,apple_carplay,android_auto,led_headlights,alloy_wheels}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;

  -- 12. mercedes-benz glc 220 d 4MATIC AMG Line 2024
  insert into public.vehicles (brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, doors, seats, origin, first_hand, price_dzd, price_type, status, is_featured,
    description_fr, description_ar, inspection_points, is_demo)
  select b.id, m.id, '220 d 4MATIC AMG Line', 2024, 'new', 0, 'diesel', 'automatique', 'suv',
    197, '2.0 d', 'Noir obsidienne', 5, 5, 'import', null, null, 'on_request', 'draft', true,
    'GLC 220 d AMG Line, transmission intégrale 4MATIC. Prix et disponibilité sur demande.', 'GLC 220 d بتجهيز AMG Line ودفع رباعي 4MATIC. السعر والتوفر عند الطلب.', '[{"label_fr": "Contrôle visuel de la carrosserie", "label_ar": "فحص بصري للهيكل"}, {"label_fr": "Niveaux et fuites moteur", "label_ar": "مستويات السوائل وتسربات المحرك"}, {"label_fr": "Freins et pneumatiques", "label_ar": "المكابح والإطارات"}]'::jsonb, true
  from public.brands b join public.models m on m.brand_id = b.id and m.slug = 'glc'
  where b.slug = 'mercedes-benz'
  returning id into v_id;

  insert into public.vehicle_images (vehicle_id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar) values
    (v_id, '/demo/front.svg', 1600, 1200, 0, true, 'Photo démo — Vue avant trois-quarts', 'صورة تجريبية — منظر أمامي جانبي'),
    (v_id, '/demo/side.svg', 1600, 1200, 1, false, 'Photo démo — Profil', 'صورة تجريبية — منظر جانبي'),
    (v_id, '/demo/rear.svg', 1600, 1200, 2, false, 'Photo démo — Vue arrière trois-quarts', 'صورة تجريبية — منظر خلفي جانبي'),
    (v_id, '/demo/interior.svg', 1600, 1200, 3, false, 'Photo démo — Habitacle', 'صورة تجريبية — المقصورة الداخلية'),
    (v_id, '/demo/dashboard.svg', 1600, 1200, 4, false, 'Photo démo — Poste de conduite', 'صورة تجريبية — لوحة القيادة'),
    (v_id, '/demo/wheel.svg', 1600, 1200, 5, false, 'Photo démo — Jante', 'صورة تجريبية — الجنط');

  insert into public.vehicle_videos (vehicle_id, kind, url, thumbnail_path, sort_order)
  values (v_id, 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', 0);

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_id, f.id from public.features f where f.key = any ('{abs,esp,airbags_front,airbags_side,airbags_curtain,aeb,lane_assist,blind_spot,climate_dual,adaptive_cruise,keyless,push_start,leather_seats,electric_seats,heated_seats,panoramic_roof,camera_360,touchscreen,apple_carplay,android_auto,gps,digital_cluster,premium_audio,wireless_charging,led_headlights,alloy_wheels,electric_tailgate}'::text[]);

  update public.vehicles set status = 'available' where id = v_id;
end;
$$;

-- 3 DEMO social_content rows (placeholder URL, flagged is_demo)
insert into public.social_content (platform, url, thumbnail_path, title, vehicle_id, is_featured, sort_order, is_demo)
select 'tiktok', 'https://www.tiktok.com/', '/demo/video.svg', x.title, v.id, true, x.ord, true
from (values
  ('Vidéo démo — Hyundai Tucson', 'tucson', 1),
  ('Vidéo démo — Toyota Corolla', 'corolla', 2),
  ('Vidéo démo — Mercedes-Benz GLC', 'glc', 3)
) as x(title, model_slug, ord)
join public.models m on m.slug = x.model_slug
join public.vehicles v on v.model_id = m.id and v.is_demo
where not exists (select 1 from public.social_content s where s.is_demo);

-- 0 testimonials (only real, consented testimonials entered in the admin)
