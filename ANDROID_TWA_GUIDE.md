# Lamsat Oumi (لمسة أمي) — Android & Google Play Readiness Guide (TWA / Bubblewrap)

> **Important Distinction**:
> - **PWA Installation (Live Immediately on Deployment)**: Android Chrome users can install Lamsat Oumi directly from the HTTPS website without visiting Google Play.
> - **Google Play Store Distribution (Optional Packaging)**: Wrapping the deployed HTTPS PWA in an Android **Trusted Web Activity (TWA)** using Google's **Bubblewrap CLI** produces a signed Android App Bundle (`.aab`) ready for review and publication in Google Play Console. The application is **not** published on Google Play until you submit the `.aab`, complete store listing assets, and pass Google Play review.

---

## 1. Prerequisites

1. **Live Production HTTPS Domain** (for example `https://lamsatoumi.ma`) deployed on Netlify with:
   - `https://<your-domain>/manifest.webmanifest`
   - `https://<your-domain>/.well-known/assetlinks.json` (served with `Content-Type: application/json`, HTTP `200`, zero redirects)
2. **Local Build Toolchain** (separate Android packaging step outside this Vite frontend):
   - Node.js 18+
   - Java JDK 17 (`JAVA_HOME` configured)
   - Android SDK Command-line Tools & Build Tools (`ANDROID_HOME` configured)
   - Bubblewrap CLI (`npm install -g @bubblewrap/cli`)
3. **Google Play Developer Account** (`play.google.com/console`).

---

## 2. Prepared Repository Assets

This repository already ships the required web-side assets for TWA:
- `public/icons/icon-192x192.png`
- `public/icons/icon-512x512.png`
- `public/icons/icon-maskable-512x512.png`
- `public/apple-touch-icon.png`
- `public/manifest.webmanifest` (generated automatically on `npm run build` with `#B88A3D` theme color and `#F3E9D8` warm ivory background)
- `twa/assetlinks.template.json` (Digital Asset Links reference template; `public/.well-known/assetlinks.json` is omitted from production builds unless `ANDROID_SHA256_FINGERPRINT` is set)
- `twa-manifest.json` (pre-filled Bubblewrap configuration template for `com.lamsatoumi.app`)

---

## 3. Generate the Signed Android Project & App Bundle (`.aab`)

Run these commands inside a separate packaging folder (e.g., `../lamsatoumi-android`), **keeping your keystore `.jks` file and passwords strictly private and outside Git**:

1. Update `host`, `iconUrl`, and `maskableIconUrl` in `twa-manifest.json` with your real production domain.
2. Initialize the TWA project from your live web manifest:
   ```bash
   bubblewrap init --manifest=https://<your-domain>/manifest.webmanifest
   ```
   Or copy `twa-manifest.json` into the packaging directory and run:
   ```bash
   bubblewrap update
   bubblewrap build
   ```
   When prompted during `bubblewrap init`, create an upload signing keystore (example alias: `lamsatoumi-upload`) and back up the keystore and password securely.
3. Bubblewrap outputs:
   - `app-release-bundle.aab` (for Google Play Console)
   - `app-release-signed.apk` (for direct USB/ADB device testing)

---

## 4. Configure Digital Asset Links (`assetlinks.json`)

For Android Chrome to hide the browser URL bar inside the Play Store TWA (true fullscreen mode), the SHA-256 fingerprint of the **signing key actually used on user devices** must match `.well-known/assetlinks.json`. Production builds never publish placeholder fingerprints by default:

1. Upload `app-release-bundle.aab` to **Google Play Console → Testing → Internal testing**.
2. Open **Play Console → Setup → App integrity → App signing** and copy the **App signing key certificate → SHA-256 certificate fingerprint**.
3. For local pre-Play APK testing, also check your upload key SHA-256:
   ```bash
   keytool -list -v -keystore android-upload-keystore.jks -alias lamsatoumi-upload
   ```
4. Set `ANDROID_SHA256_FINGERPRINT` (colon-separated uppercase hex from Play Console App Signing) and `ANDROID_PACKAGE_NAME` (default `com.lamsatoumi.app`) in Netlify environment variables and trigger a redeploy. The build script (`scripts/generate-seo.mjs`) automatically emits `dist/.well-known/assetlinks.json` only when a valid SHA-256 fingerprint is configured (see `twa/assetlinks.template.json` for structure).
5. Verify live delivery:
   ```bash
   curl -i https://<your-domain>/.well-known/assetlinks.json
   ```
   Confirm `HTTP/2 200`, `content-type: application/json`, and valid JSON.

---

## 5. Pre-Publication Testing Checklist

1. **Real Android Device Test (APK)**:
   - Install `app-release-signed.apk` via `adb install app-release-signed.apk`.
   - Launch **Lamsat Oumi** and verify:
     - Warm ivory & gold animated splash screen appears cleanly.
     - No Chrome address bar appears (confirms `assetlinks.json` verification succeeded).
     - Catalog browsing, custom 1–6 kg assortment builder, and WhatsApp external links (`wa.me`) hand off cleanly to the WhatsApp Android app.
     - Turning off Wi-Fi/Mobile Data shows the offline notice gracefully without exposing admin or private storage data.
2. **Play Console Internal Testing Track**:
   - Share the Internal Testing opt-in link with tester Google accounts and install directly from Google Play to confirm Play App Signing verification removes the browser bar.
3. **Store Listing Requirements**:
   - Complete Google Play Data Safety form (no third-party ads; optional local cart/favorites stored on device; WhatsApp order details transmitted only when customer confirms checkout).
   - Provide feature graphic (1024×500), phone screenshots (portrait), privacy policy URL, and content rating questionnaire.
