# Pabantay — Current State

> **Read this file FIRST at the start of every conversation.** Kept intentionally compact (<90 lines) for minimal token usage.
> Last Updated: 2026-12-17

## Status Summary
- **Project:** **Pabantay** (*"Pre, pabantay muna."* — *"A smarter way to code, stay sharp, and guard your setup."*) — CS student capstone project (Expo mobile/web app + BLE haptic band/tag simulator + Supabase realtime backend + upcoming CLI wrapper).
- **Repo:** `https://github.com/Gianeuz/Pabantay.git` (local `/home/gianeuz/Documents/pabantay`; PR #7 merged into `origin/main` at `07f634f`, local `main` at `0ff2295`).
- **Live Production Web App:** `https://pabantay.vercel.app` (Vercel project `pabantay`, auto-deploys from `main`).
- **Cloud Backend:** Supabase project `ginpooevqszyhvwvnqct` (`pabantay_*` tables + 3 active Edge Functions).

## Roadmap Progress
- [x] **Architecture & Plan** — Approved; diagrams & specs captured in `docs/memory/`.
- [x] **Phase 0: Monorepo, `@pabantay/core` & `@pabantay/ble`** — Domain schemas (including `AlertOutputMode` & `AlertToneStyle`), 6 haptic patterns + 4-byte GATT encoder + synchronized earbud `buildToneSchedule`, EN/FIL translations, 4 state machines (with no-wristband Phone/Earbuds routing & Safety Net support), `HardwareTransport` + `SimulatedBleTransport` + Phase 4 stub. (15/15 Vitest tests passing.)
- [x] **Phase 1: Expo Mobile & Web App (`apps/mobile`)** — Onboarding (5 screens, including no-wristband Phone Vibration & Earbuds Toot setup), 5-tab navigation (`Home`, `Start Session`, `My Gear`, `Activity Log`, `Settings`), detail/alert screens, Alert Output & Wristband hub (BLE Band / Phone Vibration / Earbuds Toot / Phone + Earbuds, Web Audio API synth + native `expo-audio` ducking cues), Figma Prototyping Kit-inspired Light Mode + Midnight Navy Dark Mode (`#0A1224` / `#111C36`), quick header Light/Dark toggle, `Inter` + `JetBrains Mono`, EN/FIL toggle, custom brand logos, Pitch/Demo Control Deck, and `mobile-native` web platform baseline + responsive layout pass.
- [x] **Phase 2: Supabase Backend & Realtime Sync** — 8 `pabantay_*` tables + RLS + Realtime publications, 3 Edge Functions (`pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`), mobile auth/sync/webhook integration, Vercel web deployment.
- [ ] **Phase 3: `packages/cli` (`@pabantay/cli`) — NEXT UP** — Node/TS CLI wrapper (`pabantay pair`, `pabantay run <cmd>`, `pabantay notify`, `pabantay demo`, `pabantay status`).
- [ ] **Phase 4: Real BLE Hardware** — Expo Dev Build + `react-native-ble-plx` ESP32/nRF52 integration in `packages/ble/src/real-ble-transport.ts`.

- **Wristband:** Starts disconnected with no sample job, logs or gear. Use Set up alerts to connect the simulated band or choose phone/earbuds. Demo → Load sample tags is opt-in.
- **Session picker:** Four cards in a 2×2 grid. Deep Work (default), Quiz/Exam, Overnight and Build. Start Session requires a custom name. Home quick starts retain presets.
- **Account access:** Optional email login and signup at /login from Intro and Settings. Guests see No profile yet in Settings, with Create account and Log in. No sample identity. Chrome checks used mocked auth. Physical phone QA pending.

- **Theme:** Web controls use bundled controls.css for instant colors, including Home cards and header. A manual choice wins over cloud refreshes for the current session.

## Active Next Step
1. Start **Phase 3 (`packages/cli`)**:
   - Scaffold `packages/cli` (`commander`, `~/.pabantay/config.json` with `0600` perms, HTTPS client to `pabantay-cli-pair` & `pabantay-job-events`, child process runner with 4KB tail ring buffer, progress/OOM/crash regex detectors, 15s heartbeat + laptop battery sampler, Vitest integration tests).
   - Wire `@pabantay/cli` into root `typecheck` and `test` scripts.

## Open Notes / Watchouts
- **Git handoff:** Suggested branch `feat/auth-and-mobile-ui` from main. Review the existing mobile tsconfig include changes before committing all.
- **Signup review (Dec 17):** Supabase email signup enabled, confirmation required. Local signup screen untracked. Verify email redirects and authenticated writes before release. Sign-out leaves gear/logs in memory and another account can inherit them.
- **Android browser vibration:** Direct 600ms test, request status and visible-tab retry for repeating alerts. Mock verified only. Physical Android test pending.
- **My Gear demo:** Proximity and motion use simulated samples. The SSH heartbeat alert is separate from tag proximity.
- **Vercel Deployment Protection:** Default team `ssoProtection` (`all_except_custom_domains`) is enabled on `pabantay.vercel.app`; user can toggle it off in Vercel Dashboard for public capstone demos.
- **Host Browser Automation:** Chrome remote debugging (`127.0.0.1:9222`) is not enabled on the user's host, so automated live browser screenshots were skipped (builds verified via `npm run build:web`, `npm test`, `npm run typecheck`, and live Vercel `READY` deploy).
- **Installed Workspace Skill:** `.agents/skills/mobile-native/SKILL.md` (from `emilkowalski/skills`) for mobile web native feel & QA.
- **Sibling / Cross-Tool Handoff:** Full Antigravity-to-ChatGPT memory snapshot saved in `docs/memory/CHATGPT_HANDOFF.md`. Sibling Antigravity conversation `"Pabantay Phase 3: CLI Wrapper & Deploy"` also exists in the workspace.

## Quick Commands
- `npm test` — Run all Vitest suites (`21/21` passing).
- `npm run typecheck` — TypeScript check across all workspaces.
- `npm run dev:web` / `npm run dev:mobile` — Local Expo dev server for browser or Expo Go. Run from repo root after `npm install`.
- `npm run build:web` — Production Expo web export (`apps/mobile/dist`).
