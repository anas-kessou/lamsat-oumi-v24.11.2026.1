# Lamsat Oumi (لمسة أمي) — Production Deployment, Security & SEO Guide

This application runs on a **100% serverless architecture**:
- **Frontend & PWA**: React 19 + Vite + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` (deployed on **Netlify**)
- **Backend / Database / Auth / Storage**: **Supabase** (`@supabase/supabase-js`)
- **Ordering Channel**: Direct **WhatsApp Click-to-Chat** (`wa.me`) with dynamically formatted order summaries

---

## 1. Supabase Database, RLS & Storage Setup

1. Create or open your project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard:
   - For a **fresh project**, execute `/supabase/schema.sql`.
   - For an **existing deployment**, execute `/supabase/migrations/20261126_security_hardening.sql`.
   - Creates/updates all 13 relational tables (`categories`, `products`, `promotions`, `promotion_products`, `application_settings`, `admin_private_settings`, `orders`, `order_items`, `custom_assortments`, `assortment_categories`, `assortment_items`, `favorites`, `admin_users`).
   - Enforces fail-closed Row Level Security (`public.is_admin()`) requiring `auth.uid() IS NOT NULL`, server-controlled `app_metadata.role = 'admin'`, and an active `public.admin_users` row (`is_active = TRUE AND role = 'admin'`).
   - Secures WhatsApp order creation via the atomic `public.create_whatsapp_order(...)` (`SECURITY DEFINER`) PostgreSQL RPC, recalculating promotional/unit/weight prices on the server with zero direct anonymous table write/read access to orders.
   - Restricts `application_settings` public reads to explicit non-sensitive storefront columns while isolating internal settings in `admin_private_settings`.
   - Secures all 4 Storage buckets (`product-images`, `category-images`, `promotion-banners`, `brand-assets`) with public read, admin-only write/update/delete (`WITH CHECK`), a **5 MB file size cap**, and strict image MIME allowlist (`image/jpeg`, `image/png`, `image/webp`).
3. Run `/supabase/seed.sql` on new projects to populate initial Moroccan categories, sample products, and default settings.

### Provision the Single Administrator Account (Trusted DB + `app_metadata`)

Public administrator signup is disabled. Create the administrator account directly in Supabase:

1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Enter the owner's email and a strong password (enable **Auto Confirm User**).
3. Copy the User **UUID** and run in **SQL Editor**:

```sql
-- 1. Register the user in public.admin_users
INSERT INTO public.admin_users (id, email, full_name, role, is_active)
VALUES (
  'PASTE-AUTH-USER-UUID-HERE',
  'owner@lamsatoumi.ma',
  'Lamsat Oumi Admin',
  'admin',
  TRUE
)
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email, role = 'admin', is_active = TRUE;

-- 2. Stamp trusted server-side app_metadata role (uneditable by client users)
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE id = 'PASTE-AUTH-USER-UUID-HERE';
```

### Password Recovery & Optional Multi-Factor Authentication (MFA)

- **Password Recovery**: Under **Authentication → URL Configuration**, set **Site URL** to `https://<your-domain>` and add `https://<your-domain>/#lamsatoumiadmin-one` to **Redirect URLs** so admin password reset emails return directly to the admin recovery screen.
- **TOTP MFA**: If you enable MFA in **Supabase Auth → Multi-Factor Authentication** and enroll a TOTP authenticator factor on the admin account, `/#lamsatoumiadmin-one` automatically prompts for the 6-digit TOTP code before granting dashboard access.

---

## 2. Environment Variables

Copy `.env.example` to `.env` for local development and set these variables in **Netlify → Site configuration → Environment variables**:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-PUBLIC-ANON-KEY
VITE_SITE_URL=https://YOUR-PRODUCTION-DOMAIN.com
```

> **Security Rule**: Never place the Supabase `service_role` key, database passwords, or private API keys in `.env` or any `VITE_` variable. Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL` belong on the frontend.

---

## 3. Netlify Deployment, Security Headers & Automatic Sitemap Updates

1. Push the repository to GitHub / GitLab and import it in **Netlify**.
2. Netlify reads `netlify.toml` and `public/_headers`:
   - **Build command**: `npm run build` (runs `scripts/generate-seo.mjs` for `sitemap.xml`, `robots.txt`, `llms.txt`, and optional `assetlinks.json`, compiles React + Workbox Service Worker via `vite build`, and runs `scripts/prerender-meta.mjs` for static route SEO metadata on `/`, `/catalog`, and `/assortment`).
   - **Publish directory**: `dist`
   - **Security Headers**: Strict `Content-Security-Policy` (without inline script execution), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `frame-ancestors 'self'`.
3. **Keeping `sitemap.xml` Fresh**:
   - Every deploy fetches active categories and products from `VITE_SUPABASE_URL` when configured.
   - To refresh `sitemap.xml` automatically whenever categories or products change, create a **Netlify Build Hook** (**Site configuration → Build & deploy → Build hooks**) and trigger a rebuild or configure a Supabase Database Webhook on `categories` / `products`.

---

## 4. Configure Storefront via Admin Portal (`/#lamsatoumiadmin-one`)

The Admin Portal is intentionally hidden from public navigation and accessible only via `https://<your-domain>/#lamsatoumiadmin-one`.

1. Sign in with your Supabase admin credentials.
2. Open **Paramètres (Settings)** to configure:
   - **WhatsApp Business Number** (digits only with country code, e.g., `212612345678`)
   - **Instagram / TikTok / Facebook** URLs (leaving any field blank hides that social icon)
   - **App Version** (`DD.MM.YYYY.build`)

---

## 5. Google Search Console & AI Search Readiness Checklist

1. After deploying to your real HTTPS domain (`VITE_SITE_URL` configured and built):
   - Open [Google Search Console](https://search.google.com/search-console) and add your domain property (verify via Netlify DNS TXT record or HTML tag).
2. Submit your sitemap:
   - Go to **Sitemaps → Add a new sitemap** and enter `sitemap.xml`.
3. Run **URL Inspection** on:
   - `https://<your-domain>/`
   - `https://<your-domain>/catalog`
   - `https://<your-domain>/assortment`
   and request indexing if needed.
4. Confirm crawler files resolve publicly with `HTTP 200`:
   - `https://<your-domain>/robots.txt`
   - `https://<your-domain>/sitemap.xml`
   - `https://<your-domain>/llms.txt`

---

## 6. PWA & Google Play (Android)

- **PWA Installation**: Works automatically on Android Chrome (`manifest.webmanifest` + Service Worker + icons). Customers can tap **Installer l’app** in the storefront menu or Chrome's install prompt.
- **Google Play Store Packaging (Optional)**: Follow [`ANDROID_TWA_GUIDE.md`](./ANDROID_TWA_GUIDE.md) to package the live HTTPS site using Bubblewrap and set `ANDROID_SHA256_FINGERPRINT` before deploying `.well-known/assetlinks.json`.
