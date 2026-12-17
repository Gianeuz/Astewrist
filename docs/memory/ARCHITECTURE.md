# Pabantay — Architecture & Code Map

> Read this file when editing code, adding features, or implementing Phase 3 CLI / Phase 4 BLE.

## Tech Stack
- **Monorepo:** npm workspaces (`packages/*`, `apps/*`), Node `v22.22.1`, TypeScript `~6.0.3`, Vitest `^5.1.0`.
- **Mobile & Web (`apps/mobile`):** Expo SDK `~58.1.3`, Expo Router `~58.1.0`, React `19.3.0`, React Native `0.88.2`, Zustand `^5.1.0`, `@supabase/supabase-js` `^2.120.0`.
- **Workspace Resolution:** `@pabantay/core` and `@pabantay/ble` export TypeScript source directly (`"main": "./src/index.ts"`), resolved via `apps/mobile/metro.config.js` and `tsconfig.json`.

## Workspace Directory Map
- `packages/core/src/` (`@pabantay/core`):
  - `schemas/domain.ts` — Zod schemas & domain types (sessions, modes, tags, jobs, alerts, logs, themes, languages).
  - `haptics/patterns.ts` — 6 haptic pattern specs + 4-byte GATT payload encoder (`[patternId, stage, intensityPct, repeat]`) + synchronized `buildToneSchedule()` for earbud cues.
  - `i18n/translations.ts` — Complete EN & FIL dictionary.
  - `machines/escalation-engine.ts` — Escalation stages (`1 → 2 → 3`), multi-channel alert output routing, & tap-to-confirm handling.
  - `machines/session-machine.ts` — Mode timers, checkpoints, wellness breaks, wake-up cutoffs.
  - `machines/proximity-machine.ts` — RSSI smoothing/hysteresis (`Near`, `Drifting`, `Too far`, `Disconnected`) + Leave-Behind vs Nap/Away triggers.
  - `machines/safety-net.ts` — Band disconnect (skipped in no-wristband modes), `<20%` battery, and `>45s` heartbeat timeout evaluator.
  - `machines/core.test.ts` — 13 unit tests.
- `packages/ble/src/` (`@pabantay/ble`):
  - `transport.ts` — `HardwareTransport` interface + `PABANTAY_BLE_GATT` UUID constants.
  - The app starts disconnected. Safety Net uses a null disconnect timestamp for a never-connected band. Only a dropped link starts the disconnect timer.
  - `simulated-transport.ts` — `SimulatedBleTransport` (powers Demo Mode & tests through the same interface as real hardware).
  - `real-ble-transport.ts` — Phase 4 `react-native-ble-plx` stub.
  - `ble.test.ts` — 2 unit tests.
- `apps/mobile/` (`@pabantay/mobile`):
  - `app/` — Expo Router routes (**NOT** `src/app/`):
    - `welcome.tsx` — signed-out landing page. In-memory guestMode opens local routes without a cloud identity. Guest state resets before account attachment.
    - `login.tsx` — optional CvSU login, signup, resend and Forgot password. PasswordRecovery uses the existing /login recovery fragment with a separate memory-only session. Root Stack.Protected admits signed-in users and explicit guests to local screens. AsyncStorage remembers onboarding completion per user. The app and Edge Functions import the eligibility check from supabase/functions/_shared/cvsu.ts.
    - `(onboarding)/`: `intro.tsx`, `permissions.tsx`, `pair-band.tsx`, `pair-tags.tsx`, `buzz-patterns.tsx`.
    - `(tabs)/`: `home.tsx`, `session.tsx`, `gear.tsx`, `log.tsx`, `settings.tsx`.
    - Modals & details: `active-session/[id].tsx`, `gear/[id].tsx`, `wristband-settings.tsx`, `alerts/session-alert.tsx`, `alerts/gear-alert.tsx`, `alerts/safety-net.tsx`, `design-system.tsx`.
  - `src/store/usePabantayStore.ts` — Central Zustand store (hardware transport, escalation loop, session, gear, jobs, logs, Supabase auth/sync/Realtime).
  - `src/services/supabase.ts`, `src/services/haptics.ts` (output coordinator), `src/services/webVibration.ts` (browser requests, fallback and visibility handling), `src/services/audio-tones.web.ts` (Web Audio API synth), and `src/services/audio-tones.ts` (native `expo-audio` playback with 24 WAV cues from `scripts/generate-earbud-tones.mjs`).
  - `src/components/`: `ui.tsx`, `GearIcons.tsx`, `DemoControlDeck.tsx`, `MobileFrame.tsx`.
  - `src/theme/tokens.ts` — Light & Dark design tokens.
- `supabase/`:
  - `config.toml` — Edge Function JWT flags.
  - `migrations/0001_pabantay_schema.sql` — 8 `pabantay_*` tables, 13 indexes, RLS, Realtime.
  - `functions/pabantay-cli-pair/index.ts` — `create` (mint 6-digit code) & `exchange` (one-time swap for SHA-256-hashed `pbt_...` token).
  - `functions/pabantay-job-events/index.ts` — Accepts `pbt_...` or user JWT, upserts `pabantay_jobs`, inserts alerts/logs, broadcasts `cli_job_event` to `pabantay:user:<uid>`.
  - `functions/pabantay-heartbeat-sweep/index.ts` — Marks stale `>45s` running/finishing jobs `heartbeat_lost`.
- `packages/cli/` (`@pabantay/cli` — **Phase 3, not yet created**):
  - Planned files: `bin.ts` (`commander`), `config.ts` (`~/.pabantay/config.json`, `0600`), `client.ts` (HTTPS + retry queue), `runner.ts` (TTY child spawn + 4KB tail ring buffer + signal traps), `detectors.ts` (progress `%`/`Epoch`/`tqdm` + OOM/crash regexes), `heartbeat.ts` (15s heartbeat + laptop battery %), `cli.test.ts`.

## BLE GATT Contract (`PABANTAY_BLE_GATT`)
- `SERVICE_UUID`: `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- `HAPTIC_CMD_CHAR_UUID`: `6e400002-b5a3-f393-e0a9-e50e24dcca9e`
- `TAP_EVENT_CHAR_UUID`: `6e400003-b5a3-f393-e0a9-e50e24dcca9e`
- `BATTERY_SERVICE_UUID`: `0000180f-0000-1000-8000-00805f9b34fb`
- `BATTERY_LEVEL_CHAR_UUID`: `00002a19-0000-1000-8000-00805f9b34fb`
- `TAG_MANUFACTURER_ID`: `0xffff`

## Phase 3 CLI Contract
- Commands: `pabantay pair [code]`, `pabantay run [--name] [--notify-at] -- <cmd...>`, `pabantay notify "<msg>"`, `pabantay demo [--scenario oom|finish|heartbeat-drop]`, `pabantay status`.
- Endpoints:
  - Pair: `POST https://ginpooevqszyhvwvnqct.supabase.co/functions/v1/pabantay-cli-pair`
  - Events: `POST https://ginpooevqszyhvwvnqct.supabase.co/functions/v1/pabantay-job-events` (`Authorization: Bearer pbt_...`)
- Event types: `started`, `progress`, `heartbeat`, `finishing`, `completed`, `crashed`, `heartbeat_lost`.

### Launch screen
- Web starts in `public/index.html`. `LaunchIntro.web.tsx` dismisses it when fonts settle. Web and native share the five 512px `public/launch-*.png` layers from `logos/pabantay_app_icon.svg`. Keep the layers and manifest icons in sync with this SVG.
- Native uses `LaunchIntro.tsx` with Expo-compatible Reanimated and Worklets. The root layout owns the intro so navigation never replays it.

## Reviewer
- `apps/mobile/app/reviewer.tsx` uses course, lesson (primary PDF ID or all) and mode parameters. Ordered checkpoints live in `lessons.ts`. `decks.ts` groups combined and alternate PDFs with the primary lessons. `src/reviewer/catalog.json` holds stable lecture IDs and object names. `decks.ts` links questions to those IDs. Keep IDs stable when adding materials.
- `LectureLink.tsx` requests five-minute signed links on demand. Session scores live only in the current study screen.
