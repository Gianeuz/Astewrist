# Pabantay — Antigravity to ChatGPT Memory Handoff

> **Purpose:** Portable, self-contained project memory & conversation history exported from Antigravity so you can upload this file to ChatGPT (or paste it into a ChatGPT Project / new chat) and continue seamlessly with full context.
>
> **Last Synced:** 2026-12-16
> **Repo:** `https://github.com/Gianeuz/Astewrist.git` (local workspace: `/home/gianeuz/Documents/astewrist`)
> **Production Web App:** `https://pabantay.vercel.app` (auto-deploys from `main`)

---

## 1. Quick Copy-Paste Prompt for ChatGPT

If you are starting a fresh ChatGPT conversation (without file upload or repo access), paste this or upload `docs/memory/CHATGPT_HANDOFF.md` + `AGENTS.md`:

> We are continuing development on **Pabantay** (*"Pre, pabantay muna."* — *"A smarter way to code, stay sharp, and guard your setup."*), a CS student capstone/thesis prototype (`https://github.com/Gianeuz/Pabantay.git`).
>
> **Follow these non-negotiable guardrails:**
> 1. **Manual Git only:** NEVER run `git commit` or `git push` automatically; give me copy-pasteable Git commands when changes are ready.
> 2. **Supabase isolation:** Project `ginpooevqszyhvwvnqct` is shared with an older app (**Pagising**). NEVER modify or drop Pagising tables (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`). All Pabantay tables/objects MUST use `pabantay_*`.
> 3. **Expo Router path:** Mobile routes live in `apps/mobile/app/` (NOT `apps/mobile/src/app/`).
> 4. **No secrets in git/docs:** Never commit `apps/mobile/.env`, `apps/mobile/dist/`, `.expo/`, or keys/tokens.
> 5. **Verification gate:** Run `npm test && npm run typecheck` after code edits, and `npm run build:web` after UI/web changes.
> 6. **Memory bank:** Read `docs/memory/CURRENT_STATE.md` first and keep `docs/memory/*` updated after meaningful work.

---

## 2. What Pabantay Is (Product Spec)

- **Concept:** A digital seatmate for CS students combining **haptic/audio session alerts**, **BLE gear proximity protection**, and **CLI/SSH job reliability monitoring** — built simulated-first behind a clean `HardwareTransport` interface ready for real ESP32/nRF52 BLE hardware.
- **3 Core Pillars:**
  1. **Smart Session & Job Alerts:** Escalating alerts (**Stage 1 → Stage 2 → Stage 3**) with wristband tap-to-confirm (`"I'm awake"`, `"Break taken"`, `"Checking error"`).
     - **4 Session Modes:** `Deep Work` (Pomodoro + 20-20-20 eye breaks + hydration nudges), `Lab / Exam` (silent checkpoints & submission countdowns), `Hackathon / Overnight` (power-nap wake-up + hard sleep-cutoff reminders), `Build / ML Watch` (tracks CLI/ML runs for finishing, completion, crash/OOM).
  2. **Setup & Essentials Guard:** BLE tags for `Laptop`, `Charger`, `USB/SSD`, `Bag`, `ID/Keys`, + `Custom`. Proximity states (`Near`, `Drifting`, `Too far`, `Disconnected`) via RSSI smoothing/hysteresis with two guard modes: `Leave-Behind Mode` and `Nap / Away Mode` (anti-theft motion spike).
  3. **Safety Net:** Monitors wristband disconnects (when in wristband mode), `<20%` battery (band/tag/laptop), and lost CLI/SSH job heartbeats (`>45s`), plus a filterable Activity Log (`All`, `Sessions`, `Jobs`, `Alerts`, `Devices`).
- **6 Distinct Haptic / Alert Patterns ("Know every buzz"):**
  - `WELLNESS_NUDGE` (`0x01`, priority 1, `• •`) — Gentle double tap (eye break / hydration).
  - `LOW_BATTERY` (`0x02`, priority 2, `• •`) — Two short buzzes (`<20%`).
  - `TIMER_JOB_WAKEUP` (`0x03`, priority 3, `• ◦ • ◦ ◦`, escalating) — Slow pulses building faster & stronger.
  - `CONNECTION_LOST` (`0x04`, priority 4, `————`) — One long buzz (band or SSH heartbeat drop).
  - `JOB_CRASH_ERROR` (`0x05`, priority 5, `! ! !`, repeatUntilAck) — Sharp triple pulse (non-zero exit / OOM).
  - `GEAR_GUARD_ALARM` (`0x06`, priority 6, `≈≈≈≈≈`, repeatUntilAck) — Rapid continuous buzzing (gear moved / left behind).
- **Multi-Channel Alert Output (No-Wristband & Earbuds Support):**
  - **4 Alert Output Modes (`AlertOutputMode`):**
    1. `wristband` — BLE wristband haptics + optional phone fallback.
    2. `phone_vibrate` — Plays all 6 escalating waveforms directly on the phone's vibration motor (no band needed).
    3. `earbuds_tone` — Synthesized rhythmic "toot" tones in earbuds mimicking each vibration waveform & escalation stage.
    4. `phone_and_earbuds` — Phone vibration + synced earbud toot cues together.
  - **3 Earbud Tone Styles (`AlertToneStyle`):** `soft_toot` (warm mellow rounded cue), `crisp_beep` (brighter triangle ping), `low_hum` (deep 24 Hz-modulated haptic-motor mimic).
- **UX, Theme & Languages:**
  - **Themes:** Light Mode default (`#FFFFFF` canvas, `#F8F9FE` flat cards, Royal Blue `#006FFD` accent) + Midnight Navy Dark Mode (`#0A1224` canvas, `#111C36` surfaces, `#3B8BFF` primary accent) + Pabantay Amber (`#FE9E38` light / `#FFA94D` dark) strictly for haptic pulses/alerts/Demo pill. Quick Light/Dark toggle in `AppHeader` and `Settings`.
  - **Typography:** `Inter` (`400`/`500`/`600`/`700`/`800`) + `JetBrains Mono` (code, GATT frames, CLI commands).
  - **Languages:** Runtime `EN` / `FIL` toggle (`packages/core/src/i18n/translations.ts`).

---

## 3. Complete Chronological History of Antigravity Work

1. **2026-12-13 — Kickoff & Architecture Alignment:**
   - Locked stack: npm workspaces monorepo, Expo SDK `~58.1.3` + Expo Router `~58.1.0`, React `19.3.0`, React Native `0.88.2`, TypeScript `~6.0.3`, Vitest `^5.1.0`, Zustand `^5.1.0`, Supabase backend, simulated-first BLE behind `HardwareTransport`.
2. **2026-12-13 — Phase 0 (`@pabantay/core` & `@pabantay/ble`):**
   - Built Zod schemas (`packages/core/src/schemas/domain.ts`), 6 haptic patterns + 4-byte GATT encoder (`encodeGattHapticFrame`), EN/FIL dictionary, `escalation-engine.ts`, `session-machine.ts`, `proximity-machine.ts`, `safety-net.ts`, and `SimulatedBleTransport` + `RealBleTransport` stub (`packages/ble`).
3. **2026-12-13 — Phase 1 (`apps/mobile` Expo App):**
   - Built 5 onboarding screens, 5-tab layout (`Home`, `Start Session`, `My Gear`, `Activity Log`, `Settings`), Active Session, Gear Detail, Wristband Settings, Design System showcase, 3 Alert screens, and interactive `DemoControlDeck.tsx`.
4. **2026-12-13 — Phase 2 (Supabase Backend & Realtime Sync):**
   - Applied `supabase/migrations/0001_pabantay_schema.sql` on `ginpooevqszyhvwvnqct` with 8 `pabantay_*` tables, 13 indexes, strict `(select auth.uid())` RLS, and `supabase_realtime` publications (0 advisor warnings on `pabantay_*` objects).
   - Deployed 3 Edge Functions: `pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`.
   - Wired `apps/mobile/src/services/supabase.ts` & `usePabantayStore.ts` (email auth, tag/session/log sync, live 6-digit CLI pairing code minting, host revocation, Realtime Broadcast + Postgres Changes, `Test Cloud Webhook`).
5. **2026-12-13 / 2026-12-14 — Vercel Production Deploy & GitHub Sync:**
   - Merged Phase 0–2 via PR #1 (`3f53107`), added `vercel.json` (`a757b5a`), linked Vercel project `pabantay` (`prj_1W9vZmvfkDsy4ozWaIgLmsBr8YPF`) auto-deploying from `main` to `https://pabantay.vercel.app`.
6. **2026-12-14 — Persistent Memory Bank & Manual Git Rule:**
   - Created `AGENTS.md` and `docs/memory/*` (PR #2, `27db63c`), then added the manual-commit-only guardrail (`01de7b9`).
7. **2026-12-14 — Mobile-Native Web & Responsiveness Pass (PR #3, `42d0f97`):**
   - Installed `.agents/skills/mobile-native/SKILL.md`. Added `apps/mobile/public/index.html` (`viewport-fit=cover`, `100dvh`, `16px` inputs preventing iOS zoom, tap highlight suppression, hover-gated styles, dynamic theme-color sync in `_layout.tsx`) and `src/theme/responsive.ts`.
8. **2026-12-14 — Figma Midnight Navy Redesign & UI Polish (PR #4 / PR #6, `2cad943`):**
   - Applied Figma *Mobile Apps – Prototyping Kit* structure, added `@expo-google-fonts/inter`, Midnight Navy Dark Mode (`#0A1224` / `#111C36`), grouped list cards with `HairlineDivider`, removed circular indicator dots, and converted `pabantay_dark.png` to transparent RGBA (`800×800`).
9. **2026-12-14 (Latest Antigravity Feature Session) — Phone Vibration & Earbuds Toot Alert Modes (PR #7, `b8a372b` merged to `origin/main` at `07f634f`):**
   - **Core (`packages/core`):** Added `AlertOutputMode` & `AlertToneStyle`, `buildToneSchedule()` + `getWaveformDurationMs()` in `haptics/patterns.ts`, no-wristband routing + mid-alert mode switching in `escalation-engine.ts`, no-wristband awareness in `safety-net.ts`, EN/FIL translations, and 3 new tests in `core.test.ts` (**15/15** tests passing total across `@pabantay/core` & `@pabantay/ble`).
   - **Mobile Audio & Haptics (`apps/mobile`):**
     - `apps/mobile/src/services/haptics.ts`: Waveform-accurate looping phone vibration across Android (`Vibration.vibrate`), iOS (`expo-haptics` timed bursts), and Web (`navigator.vibrate`), plus `playAlertOutput()` and `stopLocalAlertOutput()`.
     - `apps/mobile/src/services/audio-tones.web.ts`: Zero-asset real-time **Web Audio API** synthesizer with lowpass filter, 2nd harmonic warmth, and 24 Hz vibrato for `low_hum`.
     - `apps/mobile/src/services/audio-tones.ts`: Native iOS/Android playback using `expo-audio` (`~58.0.12`, `playsInSilentMode: true`, `interruptionMode: 'duckOthers'`) backed by 24 synthesized 16 kHz mono `.wav` cues in `apps/mobile/assets/audio/` generated by `scripts/generate-earbud-tones.mjs`.
   - **Store & UI:** Wired `alertOutputMode`, `toneStyle`, `earbudsVolumePct`, `localPlayback`, and Web Audio first-gesture unlock (`app/_layout.tsx`). Upgraded `HapticPulseBanner` (`ui.tsx`), turned `app/wristband-settings.tsx` into the **Alert Output & Wristband** hub with Stage 1/2/3 pattern previews, and integrated mode selection/feedback across `(onboarding)/pair-band.tsx`, `(onboarding)/buzz-patterns.tsx`, `(tabs)/settings.tsx`, `(tabs)/home.tsx`, `active-session/[id].tsx`, `alerts/session-alert.tsx`, `alerts/gear-alert.tsx`, `alerts/safety-net.tsx`, and `DemoControlDeck.tsx`.
   - **Verified:** `npm test` (`15/15` passing), `npm run typecheck` (`0` errors), and `npm run build:web` (`24` bundles, `74` assets, `0` `.wav` bloat in web export) all passed.

---

## 4. Current Git & Workspace Snapshot (as of 2026-12-16)

- **Current Local Branch:** `feat/phone-vibrate-earbuds-toot` at `b8a372b` (working tree clean before creating this handoff file).
- **Remote `origin/main`:** `07f634f` (`Merge pull request #7 from Gianeuz/feat/phone-vibrate-earbuds-toot`) — file tree is identical to `b8a372b`.
- **Local `main` Branch:** Still at `01de7b9` (behind `origin/main` by 10 commits). Before starting new work on `main`, fast-forward local `main`:
  ```bash
  git checkout main && git pull --ff-only origin main
  ```

---

## 5. Key Files Map

- **Root & Rules:** `AGENTS.md`, `package.json`, `vitest.config.mts`, `vercel.json`, `tsconfig.base.json`, `scripts/generate-earbud-tones.mjs`
- **Memory Bank:** `docs/memory/CURRENT_STATE.md`, `CHAT_LOG.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `INFRA_AND_DEPLOY.md`, `ISSUES_AND_FIXES.md`, `CHATGPT_HANDOFF.md`
- **`@pabantay/core` (`packages/core/src/`):**
  - `schemas/domain.ts`, `haptics/patterns.ts`, `i18n/translations.ts`
  - `machines/escalation-engine.ts`, `session-machine.ts`, `proximity-machine.ts`, `safety-net.ts`, `core.test.ts`
- **`@pabantay/ble` (`packages/ble/src/`):**
  - `transport.ts` (`PABANTAY_BLE_GATT` UUIDs + `HardwareTransport` interface)
  - `simulated-transport.ts` (`SimulatedBleTransport`)
  - `real-ble-transport.ts` (Phase 4 `react-native-ble-plx` stub — currently unimplemented)
  - `ble.test.ts`
- **`@pabantay/mobile` (`apps/mobile/`):**
  - `app/_layout.tsx`, `app/index.tsx`, `app/wristband-settings.tsx`, `app/design-system.tsx`, `app/active-session/[id].tsx`, `app/gear/[id].tsx`
  - `app/(onboarding)/`: `intro.tsx`, `permissions.tsx`, `pair-band.tsx`, `pair-tags.tsx`, `buzz-patterns.tsx`
  - `app/(tabs)/`: `_layout.tsx`, `home.tsx`, `session.tsx`, `gear.tsx`, `log.tsx`, `settings.tsx`
  - `app/alerts/`: `session-alert.tsx`, `gear-alert.tsx`, `safety-net.tsx`
  - `src/store/usePabantayStore.ts`, `src/services/haptics.ts`, `audio-tones.ts`, `audio-tones.web.ts`, `supabase.ts`
  - `src/components/`: `ui.tsx`, `GearIcons.tsx`, `DemoControlDeck.tsx`, `MobileFrame.tsx`
  - `src/theme/`: `tokens.ts`, `responsive.ts`
  - `assets/audio/`: 24 `.wav` earbud tone cues
- **Supabase (`supabase/`):**
  - `config.toml`, `migrations/0001_pabantay_schema.sql`
  - `functions/pabantay-cli-pair/index.ts`, `pabantay-job-events/index.ts`, `pabantay-heartbeat-sweep/index.ts`

---

## 6. Known Quirks & Gotchas (`ISSUES_AND_FIXES.md` Summary)

1. **`TS6059` in workspace packages:** Do NOT add `"rootDir": "src"` to package `tsconfig.json` files (e.g., `packages/ble/tsconfig.json`) because workspace packages resolve TS source directly across packages.
2. **Vitest ESM warning:** Keep root config as `vitest.config.mts` (not `.ts`).
3. **Expo SDK 58 `tabBarIcon` strict TS (`TS2322`):** Compute explicit hex color strings instead of forwarding `ColorValue` directly to `<Ionicons color={...} />`.
4. **Expo Router directory:** Routes live in `apps/mobile/app/` (not `apps/mobile/src/app/`).
5. **Supabase 2-project limit:** Free-tier limit reached; always target `ginpooevqszyhvwvnqct` with `pabantay_*` prefixes and ignore pre-existing `public.rls_auto_enable()` advisor warnings from Pagising.
6. **Vercel Deployment Protection:** Default `ssoProtection` (`all_except_custom_domains`) is enabled on `pabantay.vercel.app`; do not disable unless explicitly requested by the user.
7. **npm socket timeouts on this machine:** If `npm install` hits `ERR_SOCKET_TIMEOUT`, rerun with `--fetch-retries=5 --fetch-retry-mintimeout=15000 --fetch-retry-maxtimeout=60000 --maxsockets=6`.

---

## 7. Roadmap — What Is Next

1. **Phase 3 — `packages/cli` (`@pabantay/cli`) — NEXT UP:**
   - Scaffold `packages/cli` (`commander`, `~/.pabantay/config.json` with `0600` perms).
   - Commands: `pabantay pair [code]`, `pabantay run [--name] [--notify-at] -- <cmd...>`, `pabantay notify "<msg>"`, `pabantay demo [--scenario oom|finish|heartbeat-drop]`, `pabantay status`.
   - HTTPS client to `https://ginpooevqszyhvwvnqct.supabase.co/functions/v1/pabantay-cli-pair` and `pabantay-job-events` (`Authorization: Bearer pbt_...`).
   - TTY child process runner with 4 KB tail ring buffer, signal traps, progress/OOM/crash regex detectors, 15s heartbeat + laptop battery sampler, and Vitest integration tests; wire into root `typecheck` & `test`.
2. **Phase 4 — Real BLE Hardware (`packages/ble/src/real-ble-transport.ts`):**
   - Implement `HardwareTransport` via `react-native-ble-plx` in an Expo Dev Build against `PABANTAY_BLE_GATT` UUIDs (`6e400001/2/3-b5a3-f393-e0a9-e50e24dcca9e`) and the 4-byte GATT haptic frame `[patternCode, intensityPct, stage, repeatFlag]`.
