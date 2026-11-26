# Security Summary

**Reviewed Areas**: Frontend Services, Admin Portal, Database Schema & Migrations, Storage Policies, PWA & Hosting Headers, SEO Build Pipeline
**Hardening Actions Completed**: 12

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Client-Side Sandbox Admin Login | `src/pages/AdminLoginPage.tsx` / `src/services/authService.ts` | 173 / 122 | When Supabase environment variables were missing, the admin login page rendered a client-side sandbox password login using local browser storage and a fallback password verifier. | Critical | Fixed | Completely removed all sandbox password login code, fallback password hashes, and `localStorage` catalog mutations. Missing Supabase configuration now renders an explicit configuration error (`Configuration Supabase requise`) and blocks dashboard access in `AdminDashboardPage.tsx`. |
| Broken & Tamperable Public Order Inserts | `supabase/schema.sql` / `src/services/orderService.ts` | 523 / 38 | Direct `.insert(...).select().single()` calls on `orders` relied on public `INSERT` policies without a corresponding public `SELECT` policy, risking insert failures and leaving columns like `total_amount_mad` and `admin_internal_notes` exposed to direct table inserts. | Critical | Fixed | Dropped all direct public `INSERT` policies and `anon` table privileges on `orders`, `order_items`, `custom_assortments`, `assortment_categories`, `assortment_items`, and `favorites`. Replaced client inserts with an atomic `SECURITY DEFINER` RPC (`public.create_whatsapp_order`) with `SET search_path = public, pg_temp` that recalculates item prices, promotions, and assortment allocations strictly from database tables and returns only `(order_reference, total_amount_mad)`. |
| Fail-Closed Admin Authorization | `supabase/schema.sql` / `src/services/authService.ts` | 43 / 79 | Admin checks needed strict fail-closed enforcement across both PostgreSQL RLS and the React portal, without relying on cached session objects or skipping `app_metadata` role verification when missing. | High | Fixed | Updated `public.is_admin()` to fail closed unless `auth.uid() IS NOT NULL`, server-managed `app_metadata.role = 'admin'`, and an active `admin_users` record exists; restricted `EXECUTE` on `is_admin()` to `authenticated`; revoked client `INSERT`/`UPDATE`/`DELETE` on `admin_users`; and updated `getCurrentAdminSession` to validate the live token via `supabase.auth.getUser()` + `app_metadata.role === 'admin'` + TOTP MFA status. |
| Anonymous Policy Function Execution Interaction | `supabase/migrations/20261126_security_hardening.sql` | 58 | Public `SELECT` policies on `categories`, `products`, `promotions`, and `promotion_products` previously included `OR public.is_admin()`, which fails with permission denied once `anon` execution of `is_admin()` is revoked. | High | Fixed | Split public `SELECT` policies (evaluating only active/visible catalog conditions) from dedicated `_admin_all` (`TO authenticated`) policies so anonymous storefront reads never invoke `public.is_admin()`. |
| Column-Scoped Settings & Admin Isolation | `supabase/schema.sql` / `src/services/catalogService.ts` | 99* / 20 | `application_settings` previously exposed all columns to `anon` via `SELECT *`, mixing public storefront configuration with internal fields. | Medium | Fixed | Restricted `anon` on `application_settings` to an explicit 24-column `GRANT SELECT (...)` projection matching `PUBLIC_SETTINGS_COLUMNS`, and added a strictly admin-only `public.admin_private_settings` table with zero `anon` access. |
| Storage Bucket Update Policy & Upload Rules | `supabase/schema.sql` / `src/services/catalogService.ts` | 1031 / 116 | `admin_update_lamsat_buckets` on `storage.objects` lacked an explicit `WITH CHECK` clause, while upload handlers needed strict MIME, extension, and size checks. | Medium | Fixed | Added `WITH CHECK (bucket_id IN (...) AND public.is_admin())` to `admin_update_lamsat_buckets`, enforced server-side 5 MB / `image/jpeg|png|webp` bucket restrictions, and enforced matching client checks plus safe URL validation (`isSafeImageSrc`). |
| Unvalidated Storage Deserialization & Input Bounds | `src/context/AppContext.tsx` / `src/utils/security.ts` | 103 / 261 | Cart, favorites, and form fields required schema/numeric bounds and safe sanitization across storefront and admin forms. | Medium | Fixed | Enforced strict schema validation and bounds (`quantity: 1..100`, `weightGrams: 50..50000`, non-negative prices) on `localStorage` reads, added control-character stripping, 8+ char password rules (`AdminSettingsTab.tsx`, `AdminLoginPage.tsx`), and validated URLs/emails/dates. |
| Service Worker Cache Isolation & Safe Updates | `vite.config.ts` / `src/pwa/registerPwa.ts` | — / — | Aggressive Workbox `skipWaiting`/`clientsClaim` can disrupt active sessions, and broad Supabase storage caching needed explicit isolation from auth/REST calls. | Medium | Fixed | Switched Workbox `registerType` to `'prompt'` with an explicit user-triggered `PwaUpdateBanner` in `src/App.tsx`, restricted Supabase storage image caching solely to `(product-images|category-images|promotion-banners|brand-assets)`, and routed all other `https://*.supabase.co/*` requests and `wa.me/*` through `NetworkOnly`. |
| Production CSP, HTML Cache Headers & TWA Guard | `netlify.toml` / `public/_headers` / `scripts/generate-seo.mjs` | — / — / — | Static hosting headers needed explicit `worker-src`/`manifest-src` directives and `max-age=0, must-revalidate` for HTML shells, and an unverified `assetlinks.json` placeholder could ship in production builds. | Medium | Fixed | Added `worker-src 'self'; manifest-src 'self'` and font endpoints to CSP headers, set strict HTML revalidation headers, moved the Android template to `twa/assetlinks.template.json`, and configured `generate-seo.mjs` to omit `public/.well-known/assetlinks.json` unless `ANDROID_SHA256_FINGERPRINT` is supplied. |

*\*Line reference in `supabase/migrations/20261126_security_hardening.sql`.*

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Build & TypeScript Check | `package.json` / `tsconfig.json` | `tsc --noEmit` (`lint_applet`) and `npm run build` (`compile_applet` running `generate-seo.mjs` -> `vite build` -> `prerender-meta.mjs`) both passed after all edits. |
| Bundle & Source Static Audit | `src/` & `dist/` | Grep verified zero occurrences of `signInSandboxAdmin`, `hasCustomSandboxPassword`, `DEFAULT_ADMIN_HASH`, `SANDBOX_ADMIN_KEY`, `lamsat_sandbox_`, `service_role`, or `eval(` across `src/` and app build artifacts. |
| SEO & Static HTML Outputs | `dist/sitemap.xml`, `dist/llms.txt`, `dist/catalog/index.html`, `dist/assortment/index.html` | Verified presence of valid `manifest.webmanifest`, scoped `sw.js`, `robots.txt`, product `/catalog?product=<slug>` links in `sitemap.xml` and `llms.txt`, single non-duplicated metadata/JSON-LD tags in prerendered HTML routes, and absence of `dist/.well-known/assetlinks.json`. |
| HTML & DOM Rendering | `src/` & `index.html` | Zero raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`) in application code; JSON-LD escapes `<` (`\u003c`) and assigns via `textContent`. |

### Deployment Actions & Verification Scope
- **Live Database Execution (`NOT TESTED` locally)**: Because this environment does not connect to your live Supabase PostgreSQL instance, runtime SQL execution of `public.create_whatsapp_order`, `public.is_admin()`, RLS policies, and storage `WITH CHECK` must be verified against your live Supabase project after applying `/supabase/migrations/20261126_security_hardening.sql` (or `/supabase/schema.sql`).
- **Admin User Setup**: Ensure your admin account exists in Supabase Auth with `raw_app_meta_data = '{"role":"admin"}'` and a matching active row in `public.admin_users` (`DEPLOYMENT.md`).
- **Production Environment & Android Signing**: Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL` in Netlify; set `ANDROID_SHA256_FINGERPRINT` before building if deploying a Google Play TWA (`ANDROID_TWA_GUIDE.md`).

## PoC Verification

### 1. Eliminating Production Sandbox Admin Login Fallback

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Authentication Fallback When Environment Is Unconfigured |
| Impact | Critical |
| Affected File | `src/pages/AdminLoginPage.tsx:173`, `src/pages/AdminDashboardPage.tsx:137`, `src/services/authService.ts:122` |
| Test Scenario | Navigating directly to `/#lamsatoumiadmin-one` when `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is absent, or attempting to call any client-side sandbox login method. |

#### How It Was Fixed
Removed all client-side password hash constants, sandbox verification functions, and `localStorage` admin session storage from `src/services/authService.ts`, and replaced the sandbox form in `src/pages/AdminLoginPage.tsx` with a configuration error message while blocking dashboard rendering in `src/pages/AdminDashboardPage.tsx`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Browser opens `/#lamsatoumiadmin-one` without valid Supabase configuration (`!isSupabaseConfigured`). | Guard evaluates configuration |
| 2 | `getCurrentAdminSession` (`src/services/authService.ts:122`) immediately returns `null`; `AdminLoginPage.tsx:173` renders `Configuration Supabase requise` instead of any login form; `AdminDashboardPage.tsx:137` refuses to render. | Blocked |
| 3 | No client-side credential, local session token, or admin mutation fallback can ever succeed without live Supabase Auth + server role verification. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Verified via static inspection and `src/` / `dist/` symbol grep confirming sandbox authentication paths no longer exist in the application bundle.

---

### 2. Atomic WhatsApp Order RPC & Tamper-Resistant Pricing

#### Summary
| Field | Value |
|---|---|
| Issue Type | RLS Insert/Return Failure & Client-Supplied Order Totals/Fields |
| Impact | Critical |
| Affected File | `supabase/schema.sql:523`, `supabase/migrations/20261126_security_hardening.sql:165`, `src/services/orderService.ts:38`, `src/components/CartDrawer.tsx` |
| Test Scenario | Anonymous customer submits an order with modified `unitPriceMad`, `total_amount_mad`, `status: 'confirmed'`, or arbitrary `admin_internal_notes`, or triggers direct `INSERT` against `public.orders` / `public.order_items`. |

#### How It Was Fixed
Revoked direct `anon` table privileges and dropped all direct public `INSERT` policies on `orders` and child tables (`order_items`, `custom_assortments`, `assortment_categories`, `assortment_items`). Created `public.create_whatsapp_order(...)` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`) which recalculates prices, active promotion discounts, and assortment weights strictly from authoritative DB rows, forces `status = 'whatsapp_handoff'` and blank `admin_internal_notes`, and returns only `(order_reference, total_amount_mad)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct `anon` REST `POST` to `/rest/v1/orders` or `/rest/v1/order_items` reaches PostgreSQL. | Denied by revoked privileges / RLS |
| 2 | Frontend calls `recordWhatsappHandoffOrder` (`src/services/orderService.ts:38`), invoking `supabase.rpc('create_whatsapp_order', ...)`. | Invokes transactional RPC |
| 3 | `create_whatsapp_order` validates active products/categories, recomputes unit & promo totals in SQL, inserts parent/child rows atomically with CSPRNG reference (`gen_random_uuid()`), and returns `(order_reference, total_amount_mad)`. | **Handled Safely** |

#### Conclusion
**Code & Schema Ready (Live DB Runtime Pending)** - Client RPC integration and build verified locally; PostgreSQL execution awaits deployment of `/supabase/migrations/20261126_security_hardening.sql` on your live Supabase database.

---

### 3. Fail-Closed Database & Token Admin Authorization

#### Summary
| Field | Value |
|---|---|
| Issue Type | Mutable Claims, Cached Sessions & Policy Function Permissions |
| Impact | High |
| Affected File | `supabase/schema.sql:43`, `supabase/migrations/20261126_security_hardening.sql:22`, `src/services/authService.ts:79` |
| Test Scenario | Authenticated non-admin user attempts to call admin RPCs/tables, alters editable `user_metadata.role`, or presents a stale locally cached session. |

#### How It Was Fixed
`public.is_admin()` (`SET search_path = public, pg_temp`) fails closed unless `auth.uid()` is non-null, `app_metadata.role = 'admin'`, and an active `admin_users` record exists; `EXECUTE` is restricted to `authenticated`; public catalog `SELECT` policies avoid calling `is_admin()`; and `getCurrentAdminSession` calls `supabase.auth.getUser()` to validate live server state rather than trusting cached local JWTs.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-admin JWT calls `getCurrentAdminSession` (`src/services/authService.ts:122`) or hits admin-only RLS policies (`supabase/schema.sql:489`). | Request enters guards |
| 2 | `verifyTrustedSupabaseAdmin` rejects unless `user.app_metadata?.role === 'admin'` and `admin_users` confirms `is_active = TRUE`; `public.is_admin()` enforces the matching check inside PostgreSQL. | Denied |
| 3 | Unauthorized users are signed out cleanly on the frontend and blocked at the database layer. | **Handled Safely** |

#### Conclusion
**Code & Schema Ready (Live DB Runtime Pending)** - TypeScript checks and build succeeded; SQL policy enforcement should be smoke-tested against live Supabase Auth after setting `app_metadata.role = 'admin'`.

---

### 4. Scoped Settings Access, Storage Policies, PWA Isolation & TWA Safety

#### Summary
| Field | Value |
|---|---|
| Issue Type | Overbroad Settings Reads, Incomplete Storage Update Check, SW Caching Scope & Unconfigured `assetlinks.json` |
| Impact | Medium |
| Affected File | `supabase/migrations/20261126_security_hardening.sql:99`, `src/services/catalogService.ts:20`, `vite.config.ts`, `netlify.toml`, `scripts/generate-seo.mjs` |
| Test Scenario | Anonymous `GET /rest/v1/application_settings`, admin Storage `UPDATE` moving an object between buckets, Service Worker caching a Supabase REST call, or deploying a placeholder Android fingerprint. |

#### How It Was Fixed
Scoped `anon` `SELECT` on `application_settings` to 24 public storefront columns (`PUBLIC_SETTINGS_COLUMNS`), isolated private admin config in `public.admin_private_settings`, added `WITH CHECK` to `admin_update_lamsat_buckets`, configured Workbox `NetworkOnly` for all `supabase.co/*` requests outside the 4 public image buckets plus non-disruptive `prompt` SW updates, hardened CSP headers, and excluded `assetlinks.json` unless `ANDROID_SHA256_FINGERPRINT` is configured.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `fetchPublicStorefrontData` (`src/services/catalogService.ts:76`) selects only `PUBLIC_SETTINGS_COLUMNS`; `scripts/generate-seo.mjs` builds `dist/`. | Scoped queries & build rules run |
| 2 | Production bundle generates `dist/sw.js` with `NetworkOnly` default for `supabase.co/*`, skips `dist/.well-known/assetlinks.json` without a valid fingerprint, and writes prerendered SEO HTML for `/`, `/catalog`, and `/assortment`. | Verified in `dist/` |
| 3 | Admin-only settings stay isolated from `anon`, and offline caches contain zero private Supabase responses or auth tokens. | **Handled Safely** |

#### Conclusion
**Fix Verified Locally** - Confirmed in compiled `dist/` bundle inspection (`dist/manifest.webmanifest`, `dist/sw.js`, `dist/sitemap.xml`, `dist/llms.txt`, `dist/catalog/index.html`, `dist/assortment/index.html`, and omission of `dist/.well-known/assetlinks.json`); DB column/storage rules await live migration execution.
