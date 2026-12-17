# Astewrist — Infrastructure, Deployment & Commands

> Read this file when working with Git, Supabase, Vercel, environment variables, or builds. **Never store secret keys or tokens in this file.**

## GitHub Repository
- **Remote:** `https://github.com/Gianeuz/Astewrist.git`
- **Local Workspace:** `/home/gianeuz/Documents/astewrist`
- **Default Branch:** `main` (Vercel auto-deploys from `main`).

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
  - `pabantay-heartbeat-sweep` (`verify_jwt: true`).
- **Local Supabase CLI:** `/home/gianeuz/.supabase/bin/supabase` (also managed via `supabase_mcp`).

## Signup verification
- 2026-12-17 added and verified the exact redirect https://pabantay.vercel.app/login for signup and resend. Shared site default unchanged. Email confirmation required. Real inbox delivery and SMTP configuration unverified.
- Applied 0006_pabantay_admin_account.sql directly after 0005. Its read-only lookup depends on the internal admin summary.
- Applied 0004_pabantay_admin_dashboard.sql directly and reapplied with directory support on Dec 18. The provisioned Auth account has server-managed pabantay_admin metadata. Account recreation requires updating the pinned UUID in the RPC.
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
- Applied 0007 directly and redeployed pabantay-reviewer-pdf. The verified caller RPC returns the approved reader ID. Only the service role can record an issuance through pabantay_record_pdf_link. No signed URL is stored. Older requests have no source file.
- Created private PDF-only bucket `pabantay_reviewer` with prefix `third-year-second-sem/`. Applied 0005 after 0004 directly. It renames the original dashboard RPC to an internal summary and replaces the 0003 Storage read policy with server-only signing. Do not replay 0003 or 0004. Deployed pabantay-reviewer-pdf with caller JWT validation through PostgREST. No direct client reads or writes.
- 61 titles, 941 pages, 62 objects. The 82-page COSC 95 compilation was split into two 41-page files under the upload limit. Originals are excluded from Git and the Expo export.
