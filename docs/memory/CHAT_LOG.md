# Pabantay — Conversation & Decision Log

> **Reverse-chronological (newest at top).** Read only the top ~50–60 lines when starting a new chat to minimize token consumption. Keep each entry to 4–8 short bullets.

---

## 2026-12-14 — Full UI Optimization & Midnight Navy Dark Mode Redesign
- **Inspiration & Direction:** Inspected the Figma *Mobile Apps – Prototyping Kit* via the Figma plugin (`Styles`, `Templates`, `About`) and locked in user preferences: Royal/Navy Blue accents with Pabantay Amber reserved for haptic/alert highlights, deep Midnight Navy Dark Mode (`#0A1224` canvas / `#111C36` surfaces), Light Mode default + quick header & Settings toggle, and `Inter` + `JetBrains Mono` typography.
- **Design System & Shared Kit:** Installed `@expo-google-fonts/inter`, upgraded `apps/mobile/src/theme/tokens.ts` (`LIGHT_THEME` + Navy `DARK_THEME`, `RADII` 12px buttons / 16px flat cards, Figma `TYPE` scale), synced `apps/mobile/public/index.html` & `app/_layout.tsx` web/PWA chrome, and rebuilt `apps/mobile/src/components/ui.tsx` with `SectionHeader`, `ListRow`, `HairlineDivider`, `OptionCard`, `SegmentedControl`, and header Light/Dark toggle.
- **Full-App Screen Redesign:** Refactored all 5 tabs (`Home`, `Start Session`, `My Gear`, `Activity Log`, `Settings`), all 5 onboarding screens (full-bleed hero + pagination dots + step progress bars), Active Session, Gear Detail, Wristband Settings, Design System showcase, 3 Alert screens, and `DemoControlDeck`.
- **Verification:** `npm test` (12/12 passing), `npm run typecheck` (0 errors across all workspaces), and `npm run build:web` (24 bundles + 74 assets including `Inter` fonts) all passed. Changes left uncommitted per manual-commit guardrail.

## 2026-12-14 — User Preference: Manual Git Commits Only
- **Rule Added:** User instructed the agent to **never auto-commit or auto-push** — always let the user commit and push changes themselves (provide Git CLI commands when ready).
- **Synced:** Merged PR #2 (`docs/agent-memory-bank` → `main`, `27db63c`) and fast-forwarded local `main`.
- **Updated:** Added manual-commit guardrail to `AGENTS.md` and updated `docs/memory/CURRENT_STATE.md`.

## 2026-12-14 — Persistent Agent Memory Bank (`AGENTS.md` + `docs/memory/`)
- **Request:** User asked for an `AGENTS.md` and modular markdown memory files that track conversations/decisions across chats and are always read first in new conversations to reduce token consumption.
- **Action:** Created lean auto-loaded root `AGENTS.md` with startup/update protocols and modular `docs/memory/` files (`CURRENT_STATE.md`, `CHAT_LOG.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `INFRA_AND_DEPLOY.md`, `ISSUES_AND_FIXES.md`).
- **Fix:** Updated `apps/mobile/AGENTS.md` so Expo Router path accurately references `app/` instead of default template `src/app/` and points to root memory files.
- **Security:** Kept all memory files strictly free of secrets/API keys so they are safe to commit to GitHub.

## 2026-12-13 / 2026-12-14 — Vercel Production Deploy & GitHub Sync
- **GitHub Sync:** Merged Phase 0–2 feature branch into `main` via PR #1 (`3f53107`), resolved temporary untracked `.gitignore` & diverged local branch cleanly via `git reset --hard origin/main`, then committed & pushed `vercel.json` (`a757b5a`).
- **Vercel Setup:** Created & linked Vercel project `pabantay` (`prj_1W9vZmvfkDsy4ozWaIgLmsBr8YPF`) to `Gianeuz/Pabantay` (`main`, Node 22.x, `npm run build:web` → `apps/mobile/dist`), configured Supabase public env vars across all environments.
- **Deploy Verified:** Production deployment `dpl_EzrF4T5oKUx12T3dBiPL7xXYJWSj` reached `READY` (~72s) at `https://pabantay.vercel.app`. Noted default Vercel `ssoProtection` setting for user awareness.
- **Context Management:** Created a fresh sibling conversation `"Pabantay Phase 3: CLI Wrapper & Deploy"` (`30efe53e-5d7e-433e-a12c-f8e3cea54eb4`) and compacted context.

## 2026-12-13 — Phase 2: Cloud Supabase Backend & Realtime Sync
- **Database Decision:** Account hit Supabase free-tier 2-project limit; with user agreement, isolated Pabantay inside `Gianeuz's Project` (`ginpooevqszyhvwvnqct`) using strict `pabantay_*` table prefixes so existing Pagising tables stay untouched.
- **Schema Applied:** `supabase/migrations/0001_pabantay_schema.sql` — 8 `pabantay_*` tables, 13 indexes, fixed-`search_path` trigger, strict `(select auth.uid())` RLS, and `supabase_realtime` publications. Supabase advisors reported 0 warnings on all `pabantay_*` objects.
- **Edge Functions Deployed:** `pabantay-cli-pair`, `pabantay-job-events`, and `pabantay-heartbeat-sweep` deployed & smoke-tested (`HTTP 404` on invalid pair code, `HTTP 401` without bearer token).
- **Mobile Integration:** Wired `@supabase/supabase-js`, email auth in Settings, automatic tag/session/log sync, live 6-digit CLI pairing code minting, paired host revocation, Realtime Broadcast + Postgres Changes listeners, and `Test Cloud Webhook` trigger.

## 2026-12-13 — Phase 0 & Phase 1: Core, BLE Simulator & Expo App
- **Phase 0 (`@pabantay/core`, `@pabantay/ble`):** Built Zod domain schemas, 6 haptic patterns + 4-byte GATT frame encoder, EN/FIL dictionary, Escalation Engine, Session Machine, Proximity Machine, Safety Net evaluator, and `HardwareTransport` / `SimulatedBleTransport` / `RealBleTransport` stub. (12/12 Vitest tests passing.)
- **Phase 1 (`@pabantay/mobile`):** Built Expo SDK 58 + Expo Router app inspired by `/home/gianeuz/Downloads/pagising.pdf`: 5 onboarding screens, 5-tab navigation (`Home`, `Start Session`, `My Gear`, `Activity Log`, `Settings`), detail/alert screens, Light + High-Contrast CS Dark themes, EN/FIL toggle, custom logos from `logos/`, and Pitch/Demo Control Deck.
- **Verification:** `npm test` (12/12), `npm run typecheck` (0 errors), `npm run build:web` (24 bundles + 74 assets) all passed.

## 2026-12-13 — Project Kickoff & Architecture Alignment
- **Decisions Locked:** Capstone/thesis scope; React Native + Expo SDK 58 + Expo Router + TypeScript + Zustand; npm workspaces monorepo; simulated-first BLE behind `HardwareTransport` with documented Phase 4 GATT spec; Cloud Supabase backend; TypeScript/Node.js CLI wrapper (Phase 3); repo `https://github.com/Gianeuz/Pabantay.git`.
- **Brand & UX:** Inspired by *"Pre, pabantay muna."* and evolved from Pagising's ocean-teal (`#1C6387`) + amber (`#FE9E38`) design system with Work Sans + JetBrains Mono, 8px rhythm, and ≥44px touch targets.
