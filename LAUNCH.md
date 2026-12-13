# Guide de mise en ligne — ALLIANCE AUTO 13

Ce guide décrit les étapes exactes pour déployer **ALLIANCE AUTO 13** en production (Supabase + Edge Functions + Frontend Cloudflare Pages ou Vercel).

---

## 1. Prérequis & Création du projet Supabase

1. Créez un compte/projet sur [Supabase](https://supabase.com) :
   - **Région recommandée** : `eu-west-3` (Paris) ou `eu-central-1` (Frankfurt) pour une latence optimale vers l'Algérie.
   - Notez le **`Project Reference ID`** (`<PROJECT_REF>`), l'**`URL`** du projet et les clés **`anon`** et **`service_role`** (Settings → API).
2. Installez ou utilisez la CLI Supabase (`npx supabase` inclus dans le projet) et connectez-vous :
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF>
   ```

---

## 2. Application du schéma & des migrations (13 migrations)

Dans Supabase Dashboard → **Database → Extensions**, assurez-vous que les extensions suivantes sont activées :
- `pg_cron` (pour les résumés quotidiens/hebdomadaires et rappels de relance)
- `pg_net` (pour les appels HTTP planifiés vers les Edge Functions)

Puis poussez l'ensemble des migrations SQL (`supabase/migrations/`) :
```bash
npx supabase db push
```

> Les 13 migrations incluent : schéma initial, données de référence (58 wilayas, marques/modèles, équipements), RLS, RPCs admin, `admin_purge_demo_data`, `admin_analytics_report`, `push_subscriptions`, `telegram_*` + `pg_cron`, et `consignment_mandates` (dépôt-vente).

---

## 3. Configuration des Secrets Supabase

Générez d'abord les clés nécessaires en local :

- **Clés VAPID (Web Push iOS/Desktop)** :
  ```bash
  npx web-push generate-vapid-keys
  ```
- **Secret aléatoire** (pour `RATE_LIMIT_SALT` et `TELEGRAM_WEBHOOK_SECRET`) :
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

Configurez ensuite tous les secrets côté serveur (ne jamais les mettre dans `.env` frontend) :
```bash
npx supabase secrets set \
  SUPABASE_SERVICE_ROLE_KEY="<VOTRE_SERVICE_ROLE_KEY>" \
  RATE_LIMIT_SALT="<SECRET_ALEATOIRE_1>" \
  ALLOWED_ORIGINS="https://votre-domaine.dz,https://www.votre-domaine.dz" \
  SITE_URL="https://votre-domaine.dz" \
  TELEGRAM_BOT_TOKEN="<VOTRE_TOKEN_BOT_TELEGRAM>" \
  TELEGRAM_WEBHOOK_SECRET="<SECRET_ALEATOIRE_2>" \
  AI_API_KEY="<VOTRE_CLE_API_IA>" \
  VAPID_PUBLIC_KEY="<VOTRE_VAPID_PUBLIC_KEY>" \
  VAPID_PRIVATE_KEY="<VOTRE_VAPID_PRIVATE_KEY>"
```

*(Optionnel : si vous utilisez un fournisseur IA spécifique, définissez aussi `AI_API_URL` et `AI_MODEL`.)*

---

## 4. Déploiement des 13 Edge Functions & Webhook Telegram

Déployez toutes les Edge Functions :
```bash
npx supabase functions deploy submit-lead --no-verify-jwt
npx supabase functions deploy track-event --no-verify-jwt
npx supabase functions deploy share-preview --no-verify-jwt
npx supabase functions deploy sitemap --no-verify-jwt
npx supabase functions deploy telegram-webhook --no-verify-jwt
npx supabase functions deploy invite-user
npx supabase functions deploy set-role
npx supabase functions deploy tiktok-oembed
npx supabase functions deploy send-push
npx supabase functions deploy telegram-notify
npx supabase functions deploy daily-summary --no-verify-jwt
npx supabase functions deploy weekly-summary --no-verify-jwt
npx supabase functions deploy follow-up-reminders --no-verify-jwt
```

Enregistrez ensuite le webhook Telegram auprès de l'API Bot Telegram :
```bash
curl -X POST "https://api.telegram.org/bot<VOTRE_TOKEN_BOT_TELEGRAM>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://<PROJECT_REF>.supabase.co/functions/v1/telegram-webhook",
    "secret_token": "<TELEGRAM_WEBHOOK_SECRET>",
    "allowed_updates": ["message", "callback_query"]
  }'
```

Vérifiez le webhook :
```bash
curl "https://api.telegram.org/bot<VOTRE_TOKEN_BOT_TELEGRAM>/getWebhookInfo"
```

---

## 5. Création du premier compte `owner`

L'inscription publique est désactivée sur `/admin/login`. Créez le premier compte propriétaire directement dans Supabase :

1. Dans Supabase Dashboard → **Authentication → Users → Add user → Create new user**, créez l'utilisateur avec email et mot de passe.
2. Copiez son `User UID` (`<OWNER_UUID>`), puis exécutez dans **SQL Editor** :
   ```sql
   INSERT INTO public.profiles (id, full_name, role, language, is_active)
   VALUES ('<OWNER_UUID>', 'Propriétaire AA13', 'owner', 'fr', true)
   ON CONFLICT (id) DO UPDATE
   SET role = 'owner', is_active = true;
   ```

---

## 6. Déploiement du Frontend (Cloudflare Pages ou Vercel)

### Variables d'environnement de build
Configurez ces deux variables **uniquement** dans votre plateforme d'hébergement :
- `VITE_SUPABASE_URL` = `https://<PROJECT_REF>.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = `<VOTRE_CLE_ANON_PUBLIQUE>`
- *(Optionnel pour Web Push côté client)* `VITE_VAPID_PUBLIC_KEY` = `<VOTRE_VAPID_PUBLIC_KEY>`

### Rewrites `/v/:reference` et `/sitemap.xml`
Avant de déployer, remplacez `<PROJECT_REF>` par votre vrai ID Supabase dans :
- `public/_redirects` (pour Cloudflare Pages)
- `vercel.json` (pour Vercel)

Ces règles routent :
- `/v/:reference` et `/p/vehicules/:slug` → Edge Function `share-preview` (aperçus Open Graph WhatsApp / TikTok)
- `/sitemap.xml` → Edge Function `sitemap`
- `/*` → `/index.html` (SPA fallback)

### Commande de build
- **Build command** : `npm run build`
- **Output directory** : `dist`
- Connectez votre domaine personnalisé (ex. `allianceauto13.dz`) et activez HTTPS automatique.

---

## 7. Checklist de recette avant ouverture au public

- [ ] **Logo HD** : remplacer `public/logo.png` / icônes PWA si une version vectorielle ou ≥ 1024 px est fournie.
- [ ] **Identité & Coordonnées (`/admin/reglages`)** :
  - Renseigner téléphone, WhatsApp (`+213...`), email, adresse FR & AR, wilaya (`13 - Tlemcen`), lien Google Maps, horaires d'ouverture et liens TikTok / Instagram / Facebook / YouTube.
- [ ] **PWA iPhone du propriétaire** :
  - Ouvrir `https://votre-domaine.dz/admin` dans **Safari sur iPhone** → Partager → **Sur l'écran d'accueil** → Ouvrir l'app installée → Activer les notifications Push dans `/admin/reglages`.
- [ ] **Liaison Telegram** :
  - Dans `/admin/reglages`, cliquer sur **Générer un code de liaison**, puis envoyer `/lier <CODE>` au bot Telegram.
  - Tester une question (`/stats`) et une alerte de nouvelle demande.
- [ ] **Test bout-en-bout** :
  - Soumettre une demande d'essai ou de dépôt-vente sur `/vendre` et vérifier sa réception dans `/admin/demandes`, la notification Push et l'alerte Telegram.
  - Partager un lien court `/v/AA13-XXXX` sur WhatsApp pour vérifier la miniature Open Graph.
- [ ] **Nettoyage des données de démonstration** :
  - Dans `/admin/reglages`, cliquer sur **« Supprimer les données de démonstration »** (`admin_purge_demo_data`) avant de publier les vrais véhicules du showroom.
- [ ] **Réseaux sociaux** :
  - Mettre le lien du site ou du catalogue dans les bios TikTok, Instagram et Facebook.
