# ALLIANCE AUTO 13 — Digital Showroom, Admin PWA & Assistant Telegram

Plateforme digitale complète conçue pour **ALLIANCE AUTO 13** (concessionnaire automobile et dépôt-vente en Algérie, Wilaya 13 — Tlemcen).  
Une seule base de données **Supabase** alimente trois interfaces interconnectées :

1. **Site public bilingue (FR `/` & AR RTL `/ar`)** : catalogue haute performance pensé *mobile-first* (375 px) pour convertir le trafic TikTok / Instagram vers WhatsApp en ≤ 2 taps, avec affichage des prix en **DA** et en **millions** (`7 850 000 DA` / `785 millions`), fiches véhicules détaillées, partage social Open Graph (`/v/AA13-XXXX`) et formulaire public de dépôt-vente (`/vendre`).
2. **Application Admin PWA (`/admin`)** : installable sur iPhone (Safari → *Sur l'écran d'accueil*), gestion du stock showroom et des mandats de dépôt-vente (calcul automatique des commissions), wizard d'ajout véhicule en 6 étapes avec compression photo WebP automatique, CRM (Kanban 7 colonnes + calendrier d'essais), file d'attente hors-ligne IndexedDB et notifications Web Push.
3. **Assistant Telegram privé** : consultation du stock et des demandes en français ou en arabe (commandes slash + langage naturel via tool-calling sécurisé), confirmation obligatoire par bouton inline avant toute modification, alertes instantanées à chaque nouveau lead et résumés automatiques à 20h00 (`Africa/Algiers`).

---

## Stack technique

| Couche | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, React Router, TanStack Query, i18next (`fr` / `ar` RTL), Recharts |
| **PWA & Performance** | `vite-plugin-pwa` (Service Worker `injectManifest` scopé `/admin`), file offline IndexedDB, compression image WebP côté navigateur |
| **Backend & BDD** | Supabase PostgreSQL, Row Level Security (RLS) sur 25 tables, Storage (`vehicle-media`, `site-media`, `private-docs`), `pg_cron` / `pg_net` |
| **Serverless** | 13 Supabase Edge Functions (Deno + Zod) : `submit-lead`, `track-event`, `invite-user`, `set-role`, `tiktok-oembed`, `send-push`, `telegram-webhook`, `telegram-notify`, `daily-summary`, `weekly-summary`, `follow-up-reminders`, `share-preview`, `sitemap` |
| **Tests** | Vitest + PGlite (105 tests unitaires/intégration + 79 assertions RLS SQL), `oxlint` |

---

## Structure du projet

```text
alliance-auto-13/
├── assets/                  # Logo officiel ALLIANCE AUTO 13
├── docs/                    # Blueprint produit et spécifications
├── public/                  # Icônes PWA, robots.txt, _redirects
├── scripts/                 # Générateurs de seed et suite de tests RLS PGlite
├── src/
│   ├── components/          # Composants UI, public, admin et partagés
│   ├── hooks/               # Hooks TanStack Query, favoris, offline queue
│   ├── i18n/                # Traductions FR et AR (RTL) par namespace
│   ├── lib/                 # Client Supabase, imageProcessor, SEO JSON-LD, analytics
│   ├── pages/               # Pages publiques (/vehicules, /vendre...) & Admin (/admin/*)
│   └── sw.ts                # Service Worker PWA Admin + Web Push
├── supabase/
│   ├── functions/           # 13 Edge Functions Deno + modules partagés
│   ├── migrations/          # 13 migrations SQL idempotentes (schéma, RLS, RPCs, cron)
│   └── seed.sql             # 58 wilayas, 25 marques, 141 modèles, 48 équipements
├── CLAUDE.md                # Mémoire d'architecture et conventions du projet
└── LAUNCH.md                # Guide pas-à-pas de déploiement en production
```

---

## Démarrage en local

### 1. Prérequis
- **Node.js** ≥ 20 et **npm**
- **Supabase CLI** (via `npx supabase`)

### 2. Installation
```bash
git clone https://github.com/abdonoure19/alliance-auto-13.git
cd alliance-auto-13
npm install
cp .env.example .env.local
```

Renseignez ensuite `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans `.env.local` *(sans variables configurées, l'application démarre en mode démonstration isolé en développement uniquement)*.

### 3. Lancer le serveur de développement
```bash
npm run dev
```

---

## Scripts disponibles

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Démarre le serveur de développement Vite (`http://localhost:5173`) |
| `npm run build` | Compile l'application et génère le Service Worker dans `dist/` |
| `npm run preview` | Prévisualise le build de production localement |
| `npm test` | Exécute la suite de tests Vitest + PGlite (105 tests) |
| `npm run db:test` | Rejoue les 13 migrations + seed ×2 et vérifie les 79 règles RLS |
| `npm run lint` | Vérifie la qualité du code avec `oxlint` |

---

## Sécurité & Déploiement

- **Zéro secret côté client** : `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `AI_API_KEY` et `VAPID_PRIVATE_KEY` sont stockés uniquement dans les secrets Supabase Edge Functions.
- **Zéro donnée inventée** : les coordonnées, réseaux sociaux et horaires du showroom sont lus dynamiquement depuis la table `site_settings` et masqués tant qu'ils ne sont pas renseignés dans `/admin/reglages`.
- Consultez **[LAUNCH.md](./LAUNCH.md)** pour la procédure complète de mise en production (migrations Supabase, déploiement des 13 Edge Functions, configuration du webhook Telegram et hébergement frontend).
