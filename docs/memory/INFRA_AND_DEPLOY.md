# Astewrist — Infrastructure, Deployment & Commands

> Read this file when working with Git, Supabase, Vercel, environment variables, or builds. **Never store secret keys or tokens in this file.**

## GitHub Repository
- **Privacy boundary (2026-12-27)** — Original history, releases and workflow runs stay private. Use the separate reviewed source export in `../Astewrist-public`. `node scripts/export-public.mjs <new-directory>` selects known source paths without Git history. New files require Git tracking or intent-to-add. Never merge private branches into a public repo. Local documents and workspace memory are ignored and need private backups.
- **Remote:** `https://github.com/Gianeuz/Astewrist.git`
- **Local Workspace:** `/home/gianeuz/Documents/astewrist`
- **Default Branch:** `main` (Vercel auto-deploys from `main`).
- **Android release** — [v0.1.0-android.1](https://github.com/Gianeuz/Astewrist/releases/tag/v0.1.0-android.1) requires repository access. GitHub's source archives contain base `4e83145`. Apply the attached Android source patch to that base to obtain the build changes. The APK and SHA-256 file are separate release assets.

## Supabase Backend
- **Organization ID:** `ogywxphqscxueuhpnzbh`
- **Project:** `Gianeuz's Project` — ref `ginpooevqszyhvwvnqct`
- **Base URL:** `https://ginpooevqszyhvwvnqct.supabase.co`
- **CRITICAL Isolation Rule:** This project is shared with the user's earlier **Pagising** app (due to the 2-project free-tier limit). **NEVER modify or drop Pagising tables** (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`).
- **Astewrist Tables (all RLS-enabled via `(select auth.uid())`):**
  - `pabantay_profiles`, `pabantay_devices`, `pabantay_sessions`, `pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`, `pabantay_cli_pairing_codes`, `pabantay_cli_tokens`.
- **Realtime Publications:** `pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`, plus broadcast channel `pabantay:user:<uid>`.
- **Deployed Edge Functions:**
  - `pabantay-cli-pair` (`verify_jwt: false` — validates user JWT on `create`, one-time code on `exchange`).
  - `pabantay-job-events` (`verify_jwt: false` — validates `pbt_...` CLI token or user JWT).
  - `pabantay-reviewer-pdf` (verified caller RPC, private download and in-memory watermarking).
  - `pabantay-heartbeat-sweep` (`verify_jwt: true`).
- **Local Supabase CLI:** `/home/gianeuz/.supabase/bin/supabase` (also managed via `supabase_mcp`).

## Signup verification
- 2026-12-17 added and verified the exact redirect https://pabantay.vercel.app/login for signup and resend. Shared site default unchanged. Email confirmation required. Real inbox delivery and SMTP configuration unverified.
- Applied 0006_pabantay_admin_account.sql directly after 0005. Its read-only lookup depends on the internal admin summary.
- Applied 0004_pabantay_admin_dashboard.sql directly and reapplied with directory support on Dec 18. The provisioned Auth account has server-managed pabantay_admin metadata. The pre-0008 RPC pins the original account.
- Applied 0002_pabantay_cvsu_access.sql directly via linked SQL, outside the shared migration history. All eight restrictive policies verified. Avoid replaying it or pushing unrelated migrations. Both pabantay-cli-pair and pabantay-job-events v2 active. Shared Auth remains available to other apps.

## Vercel Deployment
- **Account / Team:** user `gianeuz`, team `team_hXdPozaxssVBooU46CsNGkLN`
- **Project:** `astewrist` (`prj_1W9vZmvfkDsy4ozWaIgLmsBr8YPF`), Node `22.x`
- **Live URLs:** `https://pabantay.vercel.app` (alias `https://pabantay-gian-59b8.vercel.app`)
- Dec 17 — GitHub and Vercel project renamed. Vercel link still displays Pabantay but repo ID matches Astewrist. Only pabantay.vercel.app is configured. Keep the current login callback until the new domain is active and allowed in Supabase.
- **Build Config (`vercel.json`):**
  - `installCommand`: `npm install`
  - `buildCommand`: `npm run build:web`
  - `outputDirectory`: `apps/mobile/dist`
  - SPA fallback rewrite `/(.*) → /index.html`
- **Deployment Protection Note:** Team default `ssoProtection` (`all_except_custom_domains`) is active. Do not alter without explicit user approval.

## Environment Variables (Names Only — Values Live in Local `.env` & Vercel)
- `apps/mobile/.env` (gitignored; template in `apps/mobile/.env.example`):
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- Both variables are configured in Vercel for `production`, `preview`, and `development`.

## Android builds and updates
- See [the installation guide](../app-updates-and-sync.md). `npm run build:android:test` creates an ignored APK under `output/`. It uses a separate test identity, local signing outside Git, no OTA and an explicit shell opt-in for study uploads.
- `apps/mobile/eas.json` sets remote build numbers with auto-increment, a preview APK and a production app bundle. Each profile names its own environment and channel. The Expo SDK 58 client uses `expo-updates` with fingerprint compatibility. Link the Expo account and configure the update URL before building for online updates.
- Configure the two public Supabase settings separately in each EAS environment. The supplied Vercel settings do not propagate to Expo. Keep test and production data separate.

## Standard Commands
```bash
npm test                  # Run all Vitest suites
npm run test:core         # Core state machine tests
npm run test:ble          # BLE simulator tests
npm run typecheck         # TypeScript check across all workspaces
npm run dev:web           # Expo web dev server
npm run dev:mobile        # Expo mobile dev server
npm run build:web         # Static web export to apps/mobile/dist
```
- **Local Tooling:** Node `v22.22.1`, npm `9.2.0`, git `2.56.1`. No global `pnpm` or `vercel` CLI installed (use `vercel-plugin_vercel` MCP for Vercel operations).

## Private reviewer library
- Applied 0007 directly and redeployed pabantay-reviewer-pdf. The verified caller RPC returns the approved reader ID. The function returns dynamically watermarked inline PDF bytes with `Cache-Control: no-store`. Only the service role can record a delivery through pabantay_record_pdf_link. No signed URL is stored. Older requests have no source file.
- Created private PDF-only bucket `pabantay_reviewer` with prefix `third-year-second-sem/`. Applied 0005 after 0004 directly. It renames the original dashboard RPC to an internal summary and replaces the 0003 Storage read policy with server-only PDF retrieval. Do not replay 0003 or 0004. Deployed pabantay-reviewer-pdf with caller JWT validation through PostgREST. No direct client reads or writes.
- 61 titles, 941 pages, 62 objects. The 82-page COSC 95 compilation was split into two 41-page files under the upload limit. Originals are excluded from Git and the Expo export.

## Pending 0008 rollout (local only, explicit approval required)
1. Review the forward-only `0008_pabantay_hardening.sql` against the target schema. Apply 0008 separately after approval and keep study sync disabled. Never replay 0002–0007 or run a blanket migration push. Gear-specific fields are deprecated but already have non-null defaults. Keep them unchanged so historical tags and older writers still work.
2. The new `pabantay_admins` table starts empty. Prepare the reviewed Auth IDs first, then immediately provision the existing administrator and approved faculty via the service role. Until provisioned the dashboard denies everyone. Require server-managed admin metadata, confirmed email, password authentication and a current session as before. Removing membership revokes dashboard access. Local 0004 now denies everyone until 0008 provisioning. Older Git versions and the previously applied RPC still contain the original identity.
3. Deploy the four functions only after the quota RPC exists and deployment is approved. Production origin is built in. Configure `PABANTAY_ALLOWED_ORIGINS` with exact comma-separated preview and local origins including scheme and port, without trailing slashes. No Origin is expected for CLI and native requests. Verify the ingress appends the trusted client address last in X-Forwarded-For. Missing addresses share one quota. Exchange allows 12 requests per source per minute and five reservations per submitted six-digit value per ten minutes. With a code-only protocol a wrong value cannot identify a different intended code. PDF rendering allows three requests per verified reader per minute.
4. In Supabase Cron configure a job named `pabantay_heartbeat_sweep` with schedule `* * * * *` to POST an empty JSON object to the project's `/functions/v1/pabantay-heartbeat-sweep`. Use a server-only Vault reference for the service-role bearer credential. Keep gateway JWT verification enabled. Verify the scheduler returns HTTP 200, check run history for errors, and verify a stopped test job becomes heartbeat_lost after the 45-second cutoff on the next sweep (up to about 105 seconds). User JWTs only sweep their own jobs. No scheduler was created locally or remotely.
5. A fresh native build is required for expo-notifications. Remote crash push still needs server-side registration, delivery and revocation.

## Study synchronization rollout (0009, local only)
- Test 0008 followed by `0009_pabantay_study_sync.sql` in a separate Supabase environment. Study sync needs the two migrations and student Auth. The function deployments and heartbeat scheduler are separate work.
- Use `EXPO_PUBLIC_STUDY_SYNC=true` on both test builds. Follow the [browser and physical phone checks](../cross-device-sync-proposal.md#test-and-release-checklist). The local disposable PostgreSQL suite and browser runs simulate Auth and live delivery.
- Production requires explicit approval. After 0008 and reviewed admin provisioning, apply 0009 separately. Confirm verified-owner RPC access, restricted direct writes and publication of only `pabantay_study_versions` among study tables. Release matching web and phone builds after verification. Disable the flag and redistribute clients to pause syncing. Preserve local journals and cloud rows.
