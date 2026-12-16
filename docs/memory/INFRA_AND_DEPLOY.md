# Pabantay — Infrastructure, Deployment & Commands

> Read this file when working with Git, Supabase, Vercel, environment variables, or builds. **Never store secret keys or tokens in this file.**

## GitHub Repository
- **Remote:** `https://github.com/Gianeuz/Pabantay.git`
- **Local Workspace:** `/home/gianeuz/Documents/pabantay`
- **Default Branch:** `main` (Vercel auto-deploys from `main`).

## Supabase Backend
- **Organization ID:** `ogywxphqscxueuhpnzbh`
- **Project:** `Gianeuz's Project` — ref `ginpooevqszyhvwvnqct`
- **Base URL:** `https://ginpooevqszyhvwvnqct.supabase.co`
- **CRITICAL Isolation Rule:** This project is shared with the user's earlier **Pagising** app (due to the 2-project free-tier limit). **NEVER modify or drop Pagising tables** (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`).
- **Pabantay Tables (all RLS-enabled via `(select auth.uid())`):**
  - `pabantay_profiles`, `pabantay_devices`, `pabantay_sessions`, `pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`, `pabantay_cli_pairing_codes`, `pabantay_cli_tokens`.
- **Realtime Publications:** `pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`, plus broadcast channel `pabantay:user:<uid>`.
- **Deployed Edge Functions:**
  - `pabantay-cli-pair` (`verify_jwt: false` — validates user JWT on `create`, one-time code on `exchange`).
  - `pabantay-job-events` (`verify_jwt: false` — validates `pbt_...` CLI token or user JWT).
  - `pabantay-heartbeat-sweep` (`verify_jwt: true`).
- **Local Supabase CLI:** `/home/gianeuz/.supabase/bin/supabase` (also managed via `supabase_mcp`).

## Signup verification
- 2026-12-17 read-only check confirmed Supabase email signup enabled with email confirmation required. Confirm production redirect allow-list and test a real signup before release.

## Vercel Deployment
- **Account / Team:** user `gianeuz`, team `team_hXdPozaxssVBooU46CsNGkLN`
- **Project:** `pabantay` (`prj_1W9vZmvfkDsy4ozWaIgLmsBr8YPF`), Node `22.x`
- **Live URLs:** `https://pabantay.vercel.app` (alias `https://pabantay-gian-59b8.vercel.app`)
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
