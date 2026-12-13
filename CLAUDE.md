# ALLIANCE AUTO 13 — mémoire projet

Showroom digital **mono-concessionnaire** (Algérie, neuf + occasion, toutes marques). Ce n'est **pas** une marketplace : seul le personnel publie.
Trois surfaces, **une** app React, **un** projet Supabase :

1. **Site public** FR (`/`) + AR RTL (`/ar/...`) — mobile 375px-first, trafic TikTok/Instagram, conversion **WhatsApp** prioritaire.
2. **Admin** privé `/admin` — PWA installable sur iPhone, rôles `owner | admin | sales | content`.
3. **Assistant Telegram** privé — Edge Functions + LLM avec tool calling (outils fixes, jamais de SQL généré).

---

## 1. Sources de vérité

| Fichier | Fait foi pour |
|---|---|
| `docs/blueprint.pdf` | Fonctionnel, UX, règles métier, FR/AR RTL, schéma Supabase, RLS, Edge Functions, PWA iPhone, Telegram, critères d'acceptation (Part H §10), ordre de build (Part I) |
| `stitch-export/` | **Direction artistique** : palette, typo, espacements, rayons, ombres, cartes, composants. **En cas de conflit visuel avec le PDF, Stitch gagne.** |
| `stitch-export/alliance_auto_13_design_system.md` | Design system Stitch (tokens YAML + do/don't) |
| `stitch-export/*/code.html` | 8 écrans de référence (homepage, catalogue, fiche véhicule — mobile + desktop ; dashboard admin iPhone + desktop). Tous partagent le même `tailwind-config`. |
| `assets/logo.jpg` | Logo officiel (447×447 JPG). **Ne jamais le redessiner.** Copie pour l'app : `src/assets/brand/logo.jpg`. |

Pour extraire le PDF en texte : `pdftotext -layout docs/blueprint.pdf out.txt` (sortie en Windows-1252).

---

## 2. Stack & commandes

React 19 + Vite 8 + TypeScript 7 (strict) · Tailwind CSS **v4** (`@tailwindcss/vite`, tokens dans `src/index.css` via `@theme`, pas de `tailwind.config`) · shadcn/ui (style new-york, `components.json`, primitives `radix-ui`) · React Router 8 · TanStack Query 5 · i18next + react-i18next · zod 4 + react-hook-form · react-helmet-async · lucide-react · Supabase JS 2 · Supabase CLI (devDependency, via `npx supabase`).

```
npm run dev          # http://localhost:5173  (.claude/launch.json → "web")
npm run build        # tsc -b && vite build
npm run lint         # oxlint
npm run db:test      # migrations + seed (x2, idempotence) + 73 assertions RLS sur PGlite (sans Docker)
npx shadcn@latest add <composant>   # puis RESTYLER selon Stitch (voir §3.7)
npx supabase start | db reset | migration new <nom> | functions serve | gen types typescript --local > src/types/database.ts
```

Variables : `.env.example` → `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`). Rien d'autre côté client.

### Arborescence

```
src/
  assets/brand/          logo
  components/ui/         shadcn restylés Stitch (Button, Badge, Sheet…)
  components/layout/     Header, BottomBar, Footer, AdminShell, StickyContactBar
  components/vehicle/    VehicleCard, PriceDisplay, SpecLine, Gallery…
  pages/public/          pages FR/AR (mêmes composants, préfixe /ar)
  pages/admin/           pages /admin
  i18n/                  init i18next + locales/{fr,ar}/{common,catalogue,vehicle,forms,admin,bot}.json
  lib/                   utils (cn), supabase (client anon), fonts (chargement arabe), price, phone…
  hooks/  types/         types/database.ts généré par supabase gen types
supabase/
  config.jsonc  migrations/  functions/<nom>/index.ts  functions/_shared/
docs/  stitch-export/  assets/   (références, ne pas modifier)
```

### Conventions établies en Phase 1
- **Supabase client** `src/lib/supabase.ts` : `supabase` vaut `null` si les variables d'env manquent → toutes les fonctions `lib/data/*` retournent un état vide propre (jamais de crash). `mediaUrl(path)` : chemins `/…` (démo, servis depuis `public/`) ou URL complètes rendus tels quels, sinon URL publique du bucket.
- **Médias démo** : `public/demo/{front,side,rear,interior,video}.svg` (placeholders neutres « Photo démo »), référencés par `vehicle_images.storage_path = '/demo/…'`.
- **Types DB** `src/types/database.ts` écrits à la main (Docker indisponible) en `type` (pas `interface`, sinon le client typé ne voit pas les vues) — à remplacer par `npx supabase gen types` dès que `supabase start` tourne.
- **RLS** : `is_privileged()` se base sur le JWT (`service_role`) ou l'absence de `request.jwt.claims`, **jamais sur `current_user`** (toujours l'owner dans une fonction SECURITY DEFINER). Pas de `FORCE ROW LEVEL SECURITY` (casserait les helpers SECURITY DEFINER et le seed). `activity_logs.actor_id` sans FK (append-only).
- **Langue** : déduite de l'URL (`useLang()`, `useLocalePath()` pour construire les liens). `PublicLayout` charge l'arabe + la police et règle `<html lang dir>`. Admin en FR pour l'instant.
- **Composants partagés** : `components/ui` (shadcn restylés : Button `primary`, Badge new/used/available/reserved/sold/negotiable/demo, Dialog, Sheet `side=start|end|bottom`, BottomSheet (vaul, poignée), Tabs, Accordion, Toaster sonner, Skeleton, Breadcrumb, DropdownMenu) · `components/shared` (PriceDisplay, SpecLine, LanguageSwitch, Logo, Seo, PageHeader, EmptyState, ErrorState). Galerie visuelle **dev uniquement** : `/dev/ui` et `/ar/dev/ui` (exclue du build).
- **Navigateur intégré** : quand le panneau est caché, ni `requestAnimationFrame` ni les événements `scroll` ne se déclenchent → tester le scroll avec la molette (`computer scroll`) + capture.

### Conventions établies en Phase 2
- **Données catalogue** : `useCatalogue()` charge un **instantané unique** (`public_vehicles` + marques + modèles actifs) ; filtres, tri et compteurs par facette sont calculés côté client (`src/lib/catalogue/filters.ts`) — adapté au stock d'un seul concessionnaire. Les vendus (< 30 j) sont dans l'instantané mais exclus des listes ; ils restent visibles dans les favoris et en fiche. `useVehicleDetail(slug)` → `null` = 404.
- **Fallback démo** : si `import.meta.env.DEV && !supabase`, `src/lib/data/demo/` (import dynamique, **absent du build prod**) sert les 12 véhicules du seed (6 photos chacun, 3 vidéos). `supabase/seed.sql` et `src/lib/data/demo/dataset.ts` sont **générés** : `python scripts/gen_seed.py supabase/seed.sql` puis `python scripts/gen_demo_ts.py` — ne pas les éditer à la main.
- **Filtres dans l'URL** : `q, etat (neuf|occasion), marque (liste), modele (si 1 marque), min, max, annee_min, annee_max, km_max, carburant, boite, carrosserie, dispo (disponible|reserve), sort (absent = recent), page (absent = 1)`. Listes séparées par des virgules. `useCatalogueFilters()` remplace l'entrée d'historique et remet `page` à 1 ; `ScrollRestoration` rétablit le défilement au retour.
- **Images** : `imageSources(path)` (`src/lib/images.ts`) → srcset 480/960/1600/2400. `VITE_IMAGE_MODE=transform` (Supabase image transformations) ou `variants` (`nom-960.webp`…) ; chemins locaux `/…` servis tels quels.
- **Contacts en dev** : `VITE_DEV_WHATSAPP` / `VITE_DEV_PHONE` (`.env.local`, numéros **fictifs**, ignorés en prod). Sans numéro : boutons WhatsApp/Appeler masqués, action principale = « Demande d'information ».
- **Formulaires** : `LeadDialog` (zod + react-hook-form, honeypot `website`) appelle `submitLead()` (`src/lib/leads.ts`) qui lève `LeadsNotAvailableError` jusqu'à la Phase 4.
- **Attribution** : `?src` + `utm_*` mémorisés en `sessionStorage` (`aa13:attribution`, premier contact) par `captureAttribution()`. `/v/:reference` est neutre en langue (ne réécrit pas `aa13:lang`) et redirige vers `/ar/…` si l'arabe est mémorisé.
- **RTL** : titres latins (modèle/version) dans `<bdi>` sinon « 208 Allure » devient « Allure 1.2 208 » en arabe.

### Conventions établies en Phase 3
- **Contenus éditables** : namespace i18n `pages` (UI des pages publiques). Textes métier lus depuis `site_settings` : `homepage` (`headline_*`, `hero_subtitle_*`, `why_points`, `faq`) et `pages` (`PagesSettings` dans `types/database.ts` : `about{story,values,gallery,team}`, `contact.map_image_path`, `legal/privacy.sections`). Tant que l'owner n'a rien saisi : FAQ et textes légaux par défaut dans `src/content/defaults.ts` (aucune coordonnée, `{{name}}` = `business_name`) ; « Pourquoi » masqué si vide.
- **Repli AR → FR** : `LocalizedText` (`components/shared`) rend le FR avec `lang="fr" dir="ltr"` quand `_ar` est vide.
- **Contacts** : hook `useContactInfo()` (`hooks/useContactInfo.ts`) + `ContactRows / ContactButtons / MapCard` (`components/shared/ContactDetails.tsx`). Chaque élément masqué si vide ; carte affichée seulement si `map_url` (image : `pages.contact.map_image_path` ou `/map-static.svg` neutre). Horaires groupés par `groupHours()` (`lib/hours.ts`).
- **Formulaires** : `LeadForm` (`components/forms/`) partagé par `LeadDialog` (fiche) et les blocs contact (`type="contact"`, `withWilaya` sur /contact).
- **Accueil** : sections dans `components/home/`, ordre fixé dans `HomePage.tsx` ; section sans données = non rendue (vedette, vidéos, témoignages…). Apparition au scroll : `<Reveal>` + classe `.reveal` (index.css). Profondeur du hero desktop : calques `.hero-layer-{bg,car,reflect}` animés en CSS pur via `animation-timeline: scroll()` (désactivé en reduced-motion / sans support).
- **Vidéos** : miniatures seules ; l'iframe officielle (`embedUrl()`, `lib/embeds.ts` : TikTok player v1, youtube-nocookie, Instagram) n'est montée qu'à l'ouverture de la modale. URL sans identifiant de vidéo → lien « Ouvrir sur … ».
- **Démo** : `gen_demo_ts.py` émet aussi `DEMO_SOCIAL` (3), `DEMO_HOMEPAGE`, `DEMO_WILAYAS` (58).
- **Build** : chunks vendor `react` / `supabase` / `radix` (`vite.config.ts`, `codeSplitting.groups`) ; locales non FR chargées via `import.meta.glob('./locales/{ar,en}/*.json')`. Le build doit rester sans aucun avertissement.

### Conventions établies en Phase 4
- **Edge Functions** `submit-lead` / `track-event` : `index.ts` minces (Deno) ; logique testable dans `supabase/functions/_shared/` (`submit-lead.ts`, `track-event.ts`, `schemas.ts` zod, `rules.ts` téléphone/source/horaires, `http.ts` CORS + hash HMAC, `alerts.ts` points d'extension Push Phase 9 / Telegram Phase 10). `verify_jwt = false` (config.jsonc), protection = zod + honeypot + rate limit.
- **SQL (service_role uniquement)** : `submit_lead(jsonb)` (upsert client par téléphone, lead, rendez-vous `requested`, notifications in-app), `record_events(jsonb)`, `check_rate_limit()` sur `rate_limit_hits` (hashs salés uniquement). Secrets ajoutés : `RATE_LIMIT_SALT`, `ALLOWED_ORIGINS`, `SITE_URL`.
- **Client** : alias `@shared/*` → `_shared` (mêmes règles côté navigateur). `lib/attribution.ts` (premier contact, source résolue), `lib/analytics.ts` (`track()`, file groupée, sendBeacon/keepalive text/plain), `lib/leads.ts` (`submitLead`, `trackContactClick` à mettre sur tout lien wa.me / tel:). Simulation dev : `lib/dev/simulateLeads.ts` (absente du build).
- **Tests** : `npm test` (Vitest + PGlite, `supabase/tests/*.test.ts`) ; `supabase/tests/db.ts` partagé avec `npm run db:test`.

### Conventions établies en Phase 5
- **Edge Functions Staff** : `invite-user` et `set-role` (`supabase/functions/_shared/staff.ts` + RPCs `service_role` `staff_actor_role`, `admin_register_invite`, `admin_set_role` dans `20261213000700_admin_staff.sql`). Vérifient le JWT, le rôle actif (`owner`/`admin` uniquement), bloquent toute action d'un `admin` sur un `owner` et la rétrogradation/désactivation du dernier `owner`, et journalisent dans `activity_logs`.
- **Auth & Permissions** : `AdminAuthContext` (`src/contexts/AdminAuthContext.tsx`) + matrice `can(...)` / `canAccessAdminPath(...)` (`src/lib/admin/permissions.ts`). `/admin/login` (mot de passe + lien magique, aucune inscription publique, `noindex`), redirection automatique des routes `/admin/*` non authentifiées avec retour vers la route demandée. Simulation dev (`src/lib/admin/devAuth.ts` + `src/lib/dev/adminDemo.ts`) chargée dynamiquement uniquement si `import.meta.env.DEV && !isSupabaseConfigured`, absente de `dist/`.
- **Shell & Vue d'ensemble Admin** : `AdminLayout` (sidebar `inline-start` desktop, bottom tab bar + FAB `+` iPhone avec `env(safe-area-inset-bottom)`, bannière hors-ligne, notifications, switch FR/AR RTL piloté par `profiles.language`, mode sombre suivant `prefers-color-scheme: dark`). Vue `/admin` (`admin_dashboard()` `security_invoker`, KPIs filtrés par rôle, graphiques `Recharts` strictement en `blue-600` / `blue-300` / `graphite-500` avec étiquettes directes, « Ventes déclarées » calculées uniquement sur `status = 'converted'` avec `final_price_dzd` via `computeDeclaredSalesDzd`).

### Conventions établies en Phase 6
- **Gestion véhicules SQL** (`20261213000800_admin_vehicles.sql`) : vue `admin_vehicles_summary` (`security_invoker`), RPCs `admin_set_vehicle_cover` (switch atomique respectant `vehicle_images_one_cover_idx`), `admin_duplicate_vehicle` (copie champs métier + `inspection_points` + `vehicle_features` en `draft`, sans photos/vidéos/référence/stats), `admin_mark_vehicle_sold` (passe en `sold` et convertit optionnellement la demande liée avec `final_price_dzd`).
- **Pipeline photo navigateur** (`src/lib/imageProcessor.ts`) : redimensionnement automatique max `2400 px` (sans agrandir), compression WebP 0.85 (repli JPEG 0.85), suppression EXIF/GPS via Canvas, avertissements non bloquants `< 1200 px` / image sombre, noms UUID dans `vehicle-media`.
- **Liste, Wizard 6 étapes & Aperçu** : `/admin/vehicules` (`AdminVehiclesPage.tsx` : recherche, chips statut, tri, swipe + feuille mobile, sélection groupée desktop, modale dédiée `sales` prix/statut uniquement, modale `Vendu` avec lead + `final_price_dzd`), wizard `/admin/vehicules/nouveau` & `/admin/vehicules/:id` (`AdminVehicleWizardPage.tsx` : auto-sauvegarde brouillon, `SearchableSelect`, pré-remplissage `body_type`, aperçu millions, validation stricte `validateVehicleForPublish` avec liens cliquables vers l'étape 1..6, aucune copie FR → AR), aperçu `/admin/vehicules/:id/apercu` (`AdminVehiclePreviewPage.tsx`). Stock dev isolé dans `src/lib/dev/adminVehiclesStore.ts` (absent de `dist/`).

### Conventions établies en Phase 7
- **CRM SQL** (`20261213000900_admin_crm.sql`) : vues `admin_leads_summary` et `admin_appointments_summary` (`security_invoker`), trigger `log_activity` ajouté sur `appointments`, RPCs atomiques `admin_update_lead_status()` (`lost` exige `lost_reason`, `reserved` crée/met à jour `reservations` et réserve le véhicule, `converted` convertit la réservation et passe le véhicule lié en `sold` avec `sold_at`), `admin_update_appointment_status()`, et `admin_lead_timeline()` (`security definer` filtré par `can_access_lead()`).
- **CRM UI** (`/admin/demandes`, `/admin/demandes/:id`) : onglets `Demandes` et `Rendez-vous (Essais)` (`?tab=rdv`), filtres communs + « Relances du jour / en retard », liste groupée par statut sur mobile, Kanban 7 colonnes glisser-déposer + bascule Liste sur desktop, modales partagées (`LeadTransitionDialogs.tsx`) pour `Perdu`/`Réservé`/`Converti`, boutons `Appeler` & `WhatsApp` (`bg-whatsapp text-navy-950`), notes internes, timeline, historique client dédupliqué par téléphone et calendrier hebdomadaire des essais (`AppointmentsTab.tsx`). Store dev isolé dans `src/lib/dev/adminLeadsStore.ts` (absent de `dist/`).

### Conventions établies en Phase 8
- **Backend Phase 8** (`20261213001000_admin_phase8.sql`, `tiktok-oembed`) : colonne `leads.first_contacted_at` alimentée par trigger (`lead_before_write`), garde `guard_site_settings_update()` affinée (`owner` = toutes colonnes ; `admin`/`content` = `homepage`/`pages`/`socials` uniquement ; `sales` interdit), RPC `admin_purge_demo_data()` (`owner` seul, supprime `is_demo = true`, coupe `demo_mode`, journalise dans `activity_logs`), RPC `admin_analytics_report()` (scopée `owner`/`admin` complet, `sales` ses leads/conversions uniquement, `content` trafic/vues uniquement), Edge Function `tiktok-oembed` (`owner`/`admin`/`content` + Zod URL TikTok HTTPS).
- **Contenu, Analytics & Réglages** : `/admin/contenu` (`AdminContentPage.tsx` : 6 onglets vidéos + oEmbed/miniature `site-media`, bannières, ordre des véhicules en vedette répercuté dans `featuredVehicles()`, accueil/FAQ, témoignages avec consentement obligatoire `consent_given`, pages légales/à propos) · `/admin/statistiques` (`AdminAnalyticsPage.tsx` : presets + dates libres, KPIs Critère 14, entonnoir 5 étapes, graphiques Recharts `blue-600`/`blue-300`/`graphite-500`, export CSV sécurisé `src/lib/csvExport.ts` avec BOM `\uFEFF` et neutralisation `=+\-@\t\r`) · `/admin/reglages` (`AdminSettingsPage.tsx` : identité/contacts/horaires/mode démo + purge double confirmation `owner`, équipe/rôles `invite-user`/`set-role` `owner`+`admin`, préférences de notifications, blocs Telegram/PWA). Store dev isolé dans `src/lib/dev/adminPhase8Store.ts` (absent de `dist/`).

### Conventions établies en Phase 9
- **PWA Admin uniquement (`/admin`)** : icônes générées depuis `assets/logo.jpg` sur `#0B1630` (`admin-icon-192.png`, `admin-icon-192-maskable.png`, `admin-icon-512.png`, `admin-icon-512-maskable.png`, `apple-touch-icon.png` 180px), `public/manifest.webmanifest` (`start_url`/`scope: "/admin"`, `theme_color: "#0B1630"`, `background_color: "#070D1A"`), lien `<link rel="manifest">` injecté via `Seo.tsx` uniquement sur `/admin*`, Service Worker custom `src/sw.ts` via `vite-plugin-pwa` (`injectManifest`, enregistré sur `/admin` scope sans toucher aux routes publiques : polices CacheFirst, API Supabase NetworkFirst, navigation `/admin*` avec repli hors-ligne bilingue FR/AR, `push` + `notificationclick`).
- **Guide iOS Safari & File hors-ligne IndexedDB** : détection `src/lib/pwa.ts` (`isIosSafari`, `isStandaloneMode`, `shouldShowIosInstallGuide`, `getWebPushAvailability`), feuille 3 étapes `InstallPwaGuide.tsx` affichée hors standalone et masquée dès passage en standalone ; file IndexedDB `src/lib/offlineQueue.ts` + `src/lib/offlineExecutor.ts` + `useOfflineQueue` (rejeu ordonné des notes, statuts leads, prix/statuts véhicules et brouillons, bannière « N modification(s) en attente » + `Synchroniser maintenant`).
- **Web Push (`send-push` & `submit-lead`)** : activation iOS standalone uniquement dans `SettingsTeamAndTools.tsx` (`src/lib/webPush.ts`, `VITE_VAPID_PUBLIC_KEY`), Edge Function `send-push` (`_shared/send-push.ts` + `_shared/web-push.ts` Web Crypto RFC 8291/8292, purge auto des abonnements `410`/`404`) et canal `push` branché dans `leadAlertChannels()` (`_shared/env.ts`). Note dev : `mediaUrl` autorise `data:image/`/`blob:` et `fetchVehicleBySlug` lit `adminVehiclesStore` avec persistance `sessionStorage`.

### Conventions établies en Phase 10
- **Liaison & SQL Telegram** (`20261213001100_telegram_bot.sql`) : colonne `leads.last_reminder_at` (anti-doublon rappels), RPCs `admin_generate_telegram_code()` (code 6 chiffres SHA-256 via `pg_catalog.sha256`, 10 min, usage unique), `admin_list_telegram_links()`, `admin_revoke_telegram_link()`, `telegram_link_by_code()` et `telegram_execute_pending_action()` (`app.actor_channel = 'telegram'`, expiration 5 min, lecture seule stricte pour `sales`, refus complet pour `content`). Planification `pg_cron` (`19:00 UTC` = `20:00 Africa/Algiers`, et `*/30 * * * *` pour `follow-up-reminders` selon `site_settings.hours`). UI dans `SettingsTeamAndTools.tsx` (compte à rebours, copie `/lier`, liste & révocation).
- **Webhook, Outils IA & Alertes** : `telegram-webhook` (contrôle `X-Telegram-Bot-Api-Secret-Token`, Zod, `/start`, `/aide`, `/lier`, `/stats`, `/demandes`, `/resume`, `/langue`, orchestration `_shared/telegram-ai.ts` + 11 outils paramétrés `_shared/telegram-tools.ts`, confirmations inline `Confirmer`/`Annuler`), `telegram-notify` + canal `telegram` dans `submit-lead` (`_shared/env.ts`), `daily-summary`, `weekly-summary`, `follow-up-reminders`.
- **Secrets & `setWebhook`** (jamais dans `src/` ni `dist/`) : `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `AI_API_KEY` (+ optionnels `AI_API_URL`, `AI_MODEL`, `CRON_SECRET`, `SITE_URL`). Commande `setWebhook` : `curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" -d "url=https://<PROJECT_REF>.supabase.co/functions/v1/telegram-webhook" -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"`.

### Conventions établies en Phase 11
- **Partage social & Sitemap Edge Functions** (`share-preview`, `sitemap`) : `_shared/share-preview.ts` lit `public_vehicles` + `public_site_settings`, échappe tout HTML, génère OG (`1200×630` Supabase render/logo) + JSON-LD `Car`/`Offer`, sert HTTP `200` sans redirection aux crawlers (`WhatsApp`, `facebookexternalhit`, `Twitterbot`, `TelegramBot`, `TikTok`, `Googlebot`...), redirige les navigateurs humains vers `/vehicules/:slug?src=share` (conservant UTM/`src`), et retourne `404` sur `draft`/`archived`/inexistant. `_shared/sitemap.ts` produit le XML bilingue (`hreflang="fr"|"ar"|"x-default"`) excluant non-publics et démo si `demo_mode = false`.
- **Rewrites & Robots** : `public/_redirects` (Cloudflare Pages) et `vercel.json` (Vercel) mappent `/v/:reference`, `/ar/v/:reference`, `/p/vehicules/:slug` → `share-preview` et `/sitemap.xml` → `sitemap` (remplacer `<PROJECT_REF>` par l'ID projet Supabase avant déploiement). `public/robots.txt` autorise `/` et bloque `/admin`.
- **SEO & Performance** : `src/lib/seoJsonLd.ts` (`buildAutoDealerJsonLd` sans champs inventés, `buildCarOfferJsonLd`, `buildBreadcrumbJsonLd`), `Seo.tsx` (`canonical` propre, `hreflang`, `og:*`, JSON-LD), et séparation complète du shell admin dans `AdminRouteShell.tsx` lazy-loadé (entrée publique `index.js` à ~31 Ko gzip, zéro admin/Recharts côté visiteur, `fetchPriority="high"` + `loading="eager"` sur hero/1re photo galerie).

### Conventions établies en Phase 11.5 (Dépôt-vente / Mandats de vente)
- **Base & Confidentialité RLS** (`20261213001300_consignment_mandates.sql`) : colonnes `ownership_type` (`own_stock` | `consignment`), `mandate_status` (`active` | `expired` | `withdrawn` | `settled`), `seller_customer_id`, `seller_net_price_dzd`, `commission_type` (`percentage` | `fixed` | `margin`), `commission_value`, `marketing_fee_dzd`, `commission_earned_dzd`, `seller_settled_at`. `public_vehicles` et `anon` n'exposent aucune colonne mandat/vendeur ; `admin_vehicles_staff_view` (`security_invoker = true`) via `vehicle_mandate_projection()` limite `sales` au seul `floor_price_dzd` (prix plancher) sans données vendeur/commission, et `content` à `null`.
- **Calculs, Règlement & Conversion 1-clic** : `src/lib/consignment.ts` aligné 1:1 avec `compute_consignment_commission` et `compute_consignment_floor_price` ; `admin_mark_vehicle_sold()` et `admin_update_lead_status()` calculent automatiquement `commission_earned_dzd` à la vente ; `admin_settle_consignment()` (`owner`/`admin` seuls) fige la commission finale et `seller_settled_at` ; `admin_convert_intake_to_vehicle()` (`owner`/`admin` seuls) convertit un lead `consignment_intake` en brouillon `consignment` sans gonfler `declared_sales_dzd`.
- **Parcours Public & Analytics** : `/vendre` et `/ar/vendre` (`SellVehiclePage.tsx`) soumettent `type = 'consignment_intake'` + `intake_vehicle` via `submit-lead` (indexés dans `sitemap`), avec alertes `[Dépôt-vente]` / `[إيداع للبيع]` côté Telegram et filtre d'origine + KPI `Commissions dépôt-vente` (encaissées vs à solder) sur `/admin` et `/admin/statistiques`.

---

## 3. Design system (extrait de Stitch — implémenté dans `src/index.css`)

### 3.1 Couleurs (palette Tailwind par défaut **supprimée** : seules celles-ci existent)

| Token | Hex | Usage (Stitch) |
|---|---|---|
| `navy-950` | `#070D1A` | Header public (mobile + desktop), hero, bottom bar publique, fonds sombres |
| `navy-900` | `#0B1630` | Footer, bande « Pourquoi », header admin iPhone, sidebar admin desktop, badge **Occasion**, texte principal sur clair |
| `navy-800` | `#12224A` | Cartes sur navy, hover sur navy, champs sur sombre |
| `blue-600` | `#1F6FEB` | **Seul accent** : CTA primaire, liens, actif, focus, badge **Neuf**, FAB admin |
| `blue-500` | `#3A8DFF` | Hover primaire, numéros « 01–04 », accents sur sombre |
| `blue-300` | `#8CC2FF` | Eyebrows sur navy, onglet actif bottom bar publique, série graphique 2 |
| `silver-300` | `#C9CED6` | Bordures inputs, hairlines (`/20`, `/30`, `/40`), texte secondaire sur navy |
| `graphite-700` | `#2B2F36` | Texte courant sur clair |
| `graphite-500` | `#5B626E` | Texte secondaire, marques en petites caps, série graphique 3 |
| `graphite-100` | `#ECEEF1` | Fonds de section clairs, fond admin, bordures de cartes, tuiles de specs |
| `white` | `#FFFFFF` | Fond principal, texte sur navy |
| `success` | `#1E9E62` | Disponible |
| `warning` | `#D98E04` | Réservé |
| `danger` | `#D64545` | Vendu, erreurs |
| `whatsapp` | `#25D366` | **Uniquement** boutons WhatsApp (texte `navy-950` semibold dessus) |

Rôles Stitch aussi disponibles tels quels (`light-surface`, `light-on-surface`, `dark-primary`…) pour porter le HTML Stitch 1:1. Rôles shadcn (`bg-primary`, `text-muted-foreground`, `border-input`…) mappés sur cette palette ; `.dark` = rôles « dark » de Stitch (admin, suit le réglage iPhone).
Interdits : dégradés décoratifs, violet, glow néon, glassmorphism (seul un scrim navy→transparent sur photo est permis).

### 3.2 Typographie

Polices auto-hébergées (Fontsource) : `Archivo Variable` (axes wght + wdth, normal + italic), `Inter Variable`, `IBM Plex Sans Arabic` 400–700 **chargée seulement en arabe** via `loadArabicFont()` (`src/lib/fonts.ts`).
Familles : `font-display`, `font-headline` (Archivo) · `font-body`, `font-label`, `font-price` (Inter) · `font-arabic`. En `lang="ar"` toutes les familles basculent sur IBM Plex Sans Arabic automatiquement.

| Classe | Taille / interligne | Graisse | Tracking |
|---|---|---|---|
| `text-display-lg` | 72 / 72 | 800 | -1.5px |
| `text-display-lg-mobile` | 32 / 34 | 800 | -0.5px |
| `text-headline-lg` | 44 / 52 | 700 | -0.5px |
| `text-headline-lg-mobile` | 30 / 36 | 700 | -0.25px |
| `text-headline-md` | 32 / 38 | 700 | -0.25px |
| `text-headline-sm` | 22 / 28 | 600 | — |
| `text-headline-sm-mobile` | 18 / 24 | 600 | — |
| `text-price-lg` | 28 / 34 | 600 | tnum |
| `text-price-md` | 22 / 28 | 600 | tnum |
| `text-body-lg` | 17 / 26 | 400 | — |
| `text-body-md` | 16 / 24 | 400 | — |
| `text-label-md` | 13 / 18 | 500 | 0.5px |
| `text-label-sm` | 12 / 16 | 500 | 1px |
| `text-arabic-display` / `-heading` / `-body` | 32/42 · 24/34 · 16/27 | 700 · 600 · 400 | — |

Hero : `font-display italic hero-slant` (skewX -8°) — **jamais en arabe** (neutralisé automatiquement). Eyebrows : `font-label text-label-sm uppercase text-blue-300`. Prix/specs : `tabular-nums`.

### 3.3 Espacements & layout
Base 4px. Nommés Stitch : `xs 4 · sm 8 · md 12 · base 16 · lg 24 · xl 32 · 2xl 48 · 3xl 64 · 4xl 96 · 5xl 128` (`p-base`, `gap-sm`, `py-4xl`…). Numériques conservés (`size-11` = 44px, `h-12` = 48px, `h-14` = 56px, `h-16` = 64px).
Conteneur : `container-page` (max 1280px, padding 20 / 32 / 48px). Sections : 64px mobile, 96px desktop. Grille 12 colonnes desktop, 4 mobile.

### 3.4 Formes, ombres, motion
- Rayons : `rounded-sm` 4px (inputs, chips, boutons, badges) · `rounded` 8px (cartes, KPI) · `rounded-md` 12px (sheets, dialogs) · `rounded-full`. `rounded-lg/xl` plafonnés à 12px — **rien de plus grand**.
- Ombres (deux seulement) : `shadow-soft` (cartes, contrôles sticky) · `shadow-lifted` (quick-search, dialogs, sheets, FAB). `shadow-bar` = ombre de la barre de contact sticky. Cartes sombres : `hairline` ou `border border-silver-300/30`.
- Signature : `cut-8deg` (36×48px, hero/featured desktop) et `cut-8deg-sm` (20×28px, cartes mobiles) — coupe 8° coin bas *inline-end*, **miroir automatique en RTL**.
- Motion : `duration-tap` 150ms · `duration-sheet` 250ms · `duration-reveal` 600ms, `ease-tap/sheet/reveal` = `cubic-bezier(0.2,0.8,0.2,1)`. Pressed : `active:scale-[0.98]` + assombrir 8%. Révélation : montée 16px + fondu, une fois. Hover carte desktop : image `scale-[1.03]` + crossfade 2e photo. `prefers-reduced-motion` → fondus uniquement (règle globale en place).
- Utilitaires : `pt-safe`, `pb-safe` (safe-area iPhone), variante `rtl:`.

### 3.5 Patterns de composants relevés dans Stitch
- **Header public** : sticky, `bg-navy-950 border-b border-silver-300/20`, 56px mobile / 72px desktop ; logo rond `size-9`/`size-11` `border-silver-300/40` + « ALLIANCE AUTO 13 » `font-display italic text-headline-sm-mobile` ; bouton langue « FR / ع » `border-silver-300/30 rounded-sm` ; WhatsApp en CTA desktop.
- **Bottom bar publique** : `fixed h-16 bg-navy-950`, 4 onglets (Accueil, Recherche, Favoris, WhatsApp), actif `text-blue-300`, inactif `text-silver-300`, WhatsApp `text-whatsapp`.
- **Hero mobile** : image 16:10 + scrim bas 48px, texte **sous** l'image ; desktop : image plein fond + scrims `from-navy-950`, `min-h-[600px]`.
- **Quick search** : carte blanche `rounded p-base shadow-lifted`, remonte sur le hero (`-mt-lg` mobile, -32px desktop) ; segmented Tous/Neuf/Occasion sur `bg-graphite-100` (actif `bg-navy-900 text-white`) ; selects `h-12 border-silver-300 rounded-sm` ; bouton « Voir N véhicules ».
- **VehicleCard** : `bg-white rounded border-graphite-100 shadow-soft overflow-hidden` ; photo 4:3 (grille) ou 16:10 + `cut-8deg-sm` (vedette) ; badge `start-md top-md rounded-sm px-sm py-xs text-label-sm uppercase` (Neuf `bg-blue-600`, Occasion `bg-navy-900`) ; cœur `end-md size-9 rounded-full bg-white` ; marque `text-label-sm uppercase text-graphite-500` ; modèle `text-headline-sm-mobile text-navy-900` ; prix `font-price text-price-md` + millions `text-label-sm text-graphite-500` ; tag « Négociable » `border-silver-300 rounded-sm` ; spec line séparée par `border-t border-graphite-100`.
- **Marques** : grille 4 col mobile, tuile `rounded border-graphite-100 p-sm` nom + compteur.
- **Pourquoi nous** : bande `bg-navy-900 py-4xl`, 4 cartes `bg-navy-800 border-silver-300/30 rounded p-lg`, numéro `font-display italic text-headline-md text-blue-500` « 01 ».
- **Fiche véhicule** : 6 tuiles specs `grid-cols-3 gap-sm`, tuile `p-sm rounded-sm bg-graphite-100` (label `text-label-sm text-graphite-500`, valeur `text-label-md font-semibold`). **StickyContactBar** : `fixed h-16 bg-white border-t-silver-300 shadow-bar px-5`, WhatsApp `w-[60%] h-12`, Appeler `flex-1 bg-navy-900`, « … » `size-12 border-silver-300`.
- **Footer** : `bg-navy-900 border-t-silver-300/20`, titres de colonnes `text-label-sm uppercase text-blue-300`, liens `text-silver-300 hover:text-white`, ligne « Prix indicatifs, sous réserve de disponibilité ».
- **Admin iPhone** : fond `bg-graphite-100` ; header `h-14 bg-navy-900` ; KPI `bg-white rounded p-base border-silver-300/40`, valeur `text-price-lg` ; bottom tab bar **blanche** 5 onglets (Accueil, Véhicules, Demandes, Contenu, Plus), actif `text-blue-600` ; FAB « + » `size-14 rounded-full bg-blue-600 shadow-lifted bottom-20 end-5`. Desktop : sidebar `navy-900`. Graphiques : `blue-600 / blue-300 / graphite-500` uniquement, labels directs.

### 3.6 Écarts PDF ↔ Stitch (Stitch appliqué)
Header public navy-950 (PDF : navy-900) · display mobile 32px (PDF : 40px) · slant = `skewX(-8deg)` + italic · texte des boutons WhatsApp navy-950 (pas blanc) · badge Occasion navy-900 (PDF : graphite) · tracking labels 0.5px/1px (PDF : 0.08em) · body 16/24. Tout le reste (rayons, ombres, motion, palette) est identique.

### 3.7 Règles d'implémentation UI
- **Logical properties partout** : `ms-/me-/ps-/pe-/start-/end-/border-s/border-e/text-start/text-end`. Jamais `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right` (sauf `inset-x-0`). Stitch écrit `inset-inline-start-sm` (invalide) → traduire en `start-sm`.
- ⚠ **Tailwind v4** : les espacements nommés masquent les tailles de conteneur → `max-w-sm` = 8px, `max-w-xl` = 32px. Utiliser `max-w-(--container-xl)`, `max-w-prose` ou `max-w-[36rem]`, **jamais** `max-w-{xs…7xl}` / `w-{sm…}`.
- `cn()` (`src/lib/utils.ts`) utilise un tailwind-merge étendu qui connaît l'échelle typo Stitch ; sans cela `text-label-md` effacerait `text-white`. Ajouter toute nouvelle taille de texte ou ombre aux deux endroits.
- Composants shadcn : après `npx shadcn add`, restyler selon Stitch (rayons 4/8/12, `font-label`, hauteurs 48px mobile / 44px desktop, couleurs Stitch). `Button` déjà fait : variantes `default | secondary | outline | outline-dark | ghost | whatsapp | destructive | link`, tailles `default | sm | icon | icon-lg`. Corriger l'import `cn` généré si le CLI écrit `from "cn"`.
- Icônes : **lucide-react** (Stitch utilise Material Symbols ; équivalents lucide pour éviter une police d'icônes lourde). Taille 20px par défaut dans les boutons.
- Cibles tactiles ≥ 44px, inputs ≥ 16px (règle globale), aucune interaction hover-only.
- **Chiffres en RTL** : envelopper prix, km, références, téléphones dans `<bdi>` ou `<span className="num">` (sinon « 7 850 000 » s'affiche « 000 850 7 » en arabe). Chiffres occidentaux dans les deux langues.
- Les surcharges arabes (pas d'uppercase / italic / tracking) sont **hors `@layer`** dans `index.css` pour battre les utilitaires — ne pas les déplacer.

---

## 4. Règles métier critiques

- **Zéro donnée inventée** : adresse, téléphone, WhatsApp, email, réseaux, horaires, témoignages viennent **uniquement** de `site_settings` (ligne unique) / tables de contenu. Vide → élément **masqué** sur le site public, placeholder neutre dans l'admin (« Numéro à configurer »). Jamais de valeur en dur, même en exemple dans le code public.
- **Prix** : `price_dzd` **bigint entier en DA**, ≥ 0. Affichage `7 850 000 DA` (fr) / `7 850 000 دج` (ar) + ligne grise `785 millions` / `785 مليون` = `price_dzd / 10000` (millions de centimes). `price_type` : `fixed` (« Prix ferme ») · `negotiable` (« Négociable ») · `on_request` → « Prix sur demande » sans chiffre.
- **Référence** `AA13-0001…` générée par séquence DB, jamais réutilisée. **Slug** = `marque-modele-version-annee-reference`.
- **Statuts véhicule** : `draft | available | reserved | sold | archived`. Public : `available`, `reserved`, et `sold` pendant 30 jours (bannière « Vendu », contact désactivé) ; ensuite 404/410. `draft`/`archived` jamais publics (404, absents des compteurs, sitemap, recherche).
- **Publication** impossible sans : marque, modèle, année, condition, carburant, boîte, prix (ou on_request), **≥ 4 photos + 1 cover** ; kilométrage obligatoire si occasion.
- **is_demo** : données démo `is_demo = true`, visibles seulement si `site_settings.demo_mode`, badge « DÉMO », suppression en une action avant lancement. Seed démo : 12 véhicules, 3 social_content, 0 témoignage, contacts `site_settings` **vides**.
- **Leads** : dédupliqués par téléphone normalisé `+213…` (customers.phone unique). Statuts `new → contacted → negotiating → test_drive_scheduled → reserved → converted`, `lost` depuis n'importe quel état **avec raison** (price, bought_elsewhere, no_answer, financing, other). Chaque changement → `activity_logs`. Lead `new` > 2h en horaires d'ouverture → relance.
- **Ventes** : seulement lead `converted` + véhicule `sold` ; montant = `final_price_dzd`, libellé « Ventes déclarées ». Ne jamais appeler les demandes des « ventes ».
- **Téléphone DZ** : `05/06/07` + 8 chiffres ou `+213…` → normalisé `+213XXXXXXXXX`. 58 wilayas depuis la table `wilayas` (01–58, name_fr, name_ar).
- **WhatsApp** : `https://wa.me/{settings.whatsapp}?text=` « Bonjour, je suis intéressé(e) par {marque} {modèle} {année} (réf. {référence}) : {url} » (version arabe sur /ar). Chaque clic → `track-event` + `submit-lead` (`whatsapp_click` / `phone_click`) avant navigation.
- Ton : confiant, précis, chiffres avant adjectifs (« 2021 · 48 000 km · Diesel · Manuelle »), pas de superlatifs. Arabe en arabe standard moderne, écrit, pas traduit automatiquement.

## 5. i18n FR/AR

- FR par défaut à `/`, AR miroir complet sous `/ar/...` avec `<html lang="ar" dir="rtl">` (basculé dynamiquement). Le switch conserve la page (`/vehicules/x` ↔ `/ar/vehicules/x`), mémorisé en localStorage (try/catch).
- Namespaces : `common, catalogue, vehicle, forms, admin, bot` (+ `en` vide préparé, non affiché).
- Énumérations (carburant, boîte, carrosserie, condition, statuts) = **clés i18n**, jamais de texte stocké.
- Contenus DB en `_fr`/`_ar` ; si `_ar` vide → afficher le FR avec `lang="fr" dir="ltr"` sur le bloc.
- Arabe : IBM Plex Sans Arabic, interligne 1.7, pas d'uppercase, pas d'oblique.
- Routes publiques : `/` · `/vehicules` · `/neufs` · `/occasions` · `/marques` · `/marques/:brand` · `/vehicules/:slug` · `/v/:reference` (lien court, stocke `?src`) · `/favoris` · `/a-propos` · `/contact` · `/faq` · `/mentions-legales` · `/confidentialite` · `*` (404 « Cette page a pris un autre virage. »).

## 6. Sécurité (non négociable)

- **RLS activé sur chaque table.** Fonction `public.has_role(text[])` SECURITY DEFINER lisant `profiles` ; toutes les policies staff passent par elle.
- `anon` : SELECT uniquement sur `public_vehicles` (vue `security_invoker`) et leurs médias, brands, models, features, vehicle_features, testimonials publiés, social_content, banners actifs, wilayas, colonnes publiques de `site_settings` (via vue). **Aucun INSERT nulle part.**
- Leads et analytics : **uniquement** via Edge Functions `submit-lead` / `track-event` (zod, honeypot, rate-limit IP hashée 5/10 min + téléphone 3/h, insert service role).
- Secrets **uniquement** en `supabase secrets` : `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `AI_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`. Le navigateur n'a que l'anon key + la session. Vérifier le bundle (`dist/`) à chaque phase.
- Matrice rôles : **owner** tout · **admin** tout sauf modifier/supprimer l'owner · **sales** lit véhicules, modifie prix + statut seulement, leads assignés à lui + non assignés, ses notes, ses stats, pas de suppression, pas de Réglages · **content** section Contenu + stats contenu seulement. Appliquer en RLS **et** masquer en UI.
- Storage : `vehicle-media` (lecture publique, écriture staff via URL signée), `site-media` (public, écriture content/admin/owner), `private-docs` (staff). Fichiers nommés par UUID, EXIF/GPS supprimés.
- `activity_logs` append-only ; supprimer un véhicule = archiver (purge owner après 30 j). Leads > 24 mois anonymisés (loi 18-07).
- Telegram : rejet sans header `X-Telegram-Bot-Api-Secret-Token` valide ; comptes non liés → une phrase neutre ; liaison `/lier 123456` (code 6 chiffres hashé, 10 min, usage unique) ; toute écriture → `telegram_pending_actions` + boutons Confirmer/Annuler (expire 5 min), `actor_channel = telegram`.
- Edge Functions : Deno/TS, zod sur chaque entrée, **ne jamais logger de données personnelles**.

## 7. Modèle de données (résumé — détail Part G du PDF)

`profiles, brands, models, vehicles, vehicle_images, vehicle_videos, features, vehicle_features, customers, leads, lead_notes, appointments, reservations, testimonials, social_content, banners, site_settings (1 ligne), notifications, push_subscriptions, activity_logs, analytics_events, telegram_links, telegram_link_codes, telegram_pending_actions, wilayas`.
PK uuid, `created_at/updated_at` + triggers. Contraintes : référence via séquence `'AA13-' || lpad(n,4,'0')`, slug unique, `price_dzd bigint >= 0`, CHECK sur les enums, une seule cover par véhicule (index unique partiel), `lost_reason` requis si `lost`.
Triggers : activity_logs (vehicles, leads, lead_notes, reservations, profiles.role), `sold_at` à la vente, `published_at` à la 1re publication, réservation → véhicule `reserved`.
Vues `security_invoker` : `public_vehicles`, `vehicle_stats_daily`, `leads_by_source`, `top_vehicles_7d`, `kpi_overview`.
Edge Functions : `submit-lead, track-event, share-preview, sitemap, invite-user, set-role, telegram-webhook, telegram-notify, daily-summary (pg_cron 20:00 Africa/Algiers), weekly-summary (dim. 20:00), follow-up-reminders (30 min)`.
Événements analytics : `page_view, vehicle_view, search, filter_open, gallery_open, video_play, whatsapp_click, phone_click, share_click, favorite_add, form_start, form_submit(type), tiktok_link_open` + session id aléatoire, langue, device, referrer, UTM/`src`, vehicle_id — aucune donnée personnelle.

## 8. PWA iPhone (/admin uniquement)
Manifest : name « ALLIANCE AUTO 13 Admin », short_name « AA13 Admin », `start_url`/`scope` `/admin`, standalone, theme `#0B1630`, background `#070D1A`, icônes 192/512 (any + maskable) + apple-touch-icon 180. vite-plugin-pwa (shell admin + polices en précache, network-first API). Écran guide d'installation (Partager → Sur l'écran d'accueil) si non standalone. Push seulement installé + après un tap (iOS 16.4+). Pas de background sync : file IndexedDB rejouée à l'ouverture, bannière « N modifications en attente ». Le site public n'est **pas** une PWA.

## 9. Performance & SEO
LCP < 2.5s, CLS < 0.1, INP < 200ms (Android moyen 4G) ; Lighthouse mobile fiche véhicule : Perf ≥ 85, A11y ≥ 95, SEO ≥ 95. Hero `fetchpriority=high`, autres images lazy + srcset 480/960/1600/2400 (transformations Supabase) avec ratio fixe ; code splitting par route ; TikTok/carte chargés à l'interaction. Helmet par route FR/AR, canonical, hreflang, JSON-LD (AutoDealer, Car+Offer, BreadcrumbList, FAQPage), `robots.txt` bloque `/admin`, admin `noindex`.

---

## 10. Checklist des 12 phases (Part I du PDF)

Chaque phase se termine par son checkpoint ; ne pas passer à la suivante sans feu vert.

- [x] **Phase 0 — Initialisation** : Vite + React + TS + Tailwind v4 + shadcn/ui + Supabase CLI (`supabase init`), tokens Stitch, CLAUDE.md.
- [x] **Phase 1 — Fondations** : toutes les tables, enums, séquences, triggers, vues, RLS, buckets, seed (marques/modèles DZ, features, 58 wilayas, 12 véhicules démo `is_demo`) ; tokens, polices, i18n fr/ar + RTL, shells de layout, composants partagés. ✅ *anon ne lit que `public_vehicles` ; `/ar` est RTL.*
- [x] **Phase 2 — Catalogue & fiche véhicule** : VehicleCard, catalogue avec filtres URL + FilterSheet mobile, fiche avec galerie, viewer plein écran, StickyContactBar, lien WhatsApp. ✅ *critères 1–4.*
- [x] **Phase 3 — Homepage & pages publiques** : hero, quick search compteur live, vedette, arrivages, marques, vidéos (modal TikTok), témoignages, contact, À propos, FAQ, légal, 404. ✅ *tous les textes et contacts lus depuis `site_settings`.*
- [x] **Phase 4 — Backend leads** : `submit-lead`, `track-event`, tous les formulaires, événements, capture source/UTM. ✅ *critère 7 (sans Telegram) et 9.*
- [x] **Phase 5 — Shell admin & auth** : login, invitations, rôles, bottom tab bar + sidebar, KPI + graphiques. ✅ *critère 8.*
- [x] **Phase 6 — Gestion véhicules** : liste, wizard 6 étapes (caméra, réordonner, cover), validation de publication, statuts, dupliquer, aperçu. ✅ *critère 5.*
- [x] **Phase 7 — CRM** : liste + Kanban, détail lead, notes, relances, historique client, agenda essais, Appeler/WhatsApp. ✅ *un lead New → Converted passe le véhicule en Sold.*
- [x] **Phase 8 — Contenu, analytics, réglages** : vidéos TikTok, bannières, textes homepage, témoignages, statistiques + funnel + CSV, réglages, suppression des données démo. ✅ *oEmbed TikTok, consentement témoignages, analytics scopées par rôle, export CSV sûr, purge démo atomique.*
- [x] **Phase 9 — PWA iPhone** : manifest, icônes, service worker, guide d'installation, safe areas, file hors-ligne, web push. ✅ *manifeste `/admin`, SW `injectManifest`, file IndexedDB + bannière sync, Web Push VAPID/RFC 8291 + nettoyage `410`, parcours Critère 6.*
- [x] **Phase 10 — Assistant Telegram** : bot @BotFather, secrets, `telegram-webhook` + secret token, liaison, commandes slash, puis outils IA + confirmations, puis résumés planifiés. ✅ *critère 10 (`telegram-webhook`, `/lier` 6 chiffres, outils IA scopés par rôle, confirmation 5 min, `actor_channel = 'telegram'`, résumés & rappels).*
- [x] **Phase 11 — SEO & partage** : `share-preview`, liens courts, sitemap, JSON-LD, hreflang, robots.txt, passe performance. ✅ *critères 11–13 (`share-preview`, `sitemap.xml`, `AutoDealer`/`Car`+`Offer`/`FAQPage`/`BreadcrumbList`, `hreflang`, `robots.txt`, séparation `AdminRouteShell`, scan `dist/`).*
- [x] **Phase 11.5 — Dépôt-vente / Mandats de vente** : colonnes `vehicles` + vue `admin_vehicles_staff_view`, wizard étape 4, règlement `admin_settle_consignment`, conversion 1-clic `admin_convert_intake_to_vehicle`, KPI commissions & filtre origine, parcours public `/vendre` & `/ar/vendre` (`consignment_intake`). ✅ *confidentialité `sales`/`anon`, calcul commissions, 105/105 Vitest, 79/79 db:test.*
- [x] **Phase 12 — Lancement** : réglages remplis par l'owner, vrais véhicules, suppression démo, domaine, liens courts dans les bios. ✅ *les 14 critères d'acceptation.*

## 11. Questions ouvertes (owner)
Adresse et wilaya du showroom · numéros WhatsApp et téléphone · comptes officiels TikTok/Instagram/Facebook · faut-il expliquer « 13 » (code wilaya de Tlemcen) · **logo vectoriel ou PNG ≥ 1024px** (le JPG actuel fait 447px : insuffisant pour l'icône PWA 512 maskable et les images Open Graph 1200×630).
