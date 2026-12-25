# Astewrist — Architecture & Code Map

> Read this file when editing code, adding features, or implementing Phase 3 CLI / Phase 4 BLE.

## Tech Stack
- **Monorepo:** npm workspaces (`packages/*`, `apps/*`), Node `v22.22.1`, TypeScript `~6.0.3`, Vitest `^5.1.0`.
- **Mobile & Web (`apps/mobile`):** Expo SDK `~58.1.3`, Expo Router `~58.1.0`, React `19.3.0`, React Native `0.88.2`, Zustand `^5.1.0`, `@supabase/supabase-js` `^2.120.0`.
- **Workspace Resolution:** `@astewrist/core` and `@astewrist/ble` export TypeScript source directly (`"main": "./src/index.ts"`), resolved via `apps/mobile/metro.config.js` and `tsconfig.json`.

## Workspace Directory Map
- `packages/core/src/` (`@astewrist/core`):
  - `schemas/domain.ts` — Zod schemas & domain types (sessions incl. optional `OvernightPreset`, modes, jobs, alerts, logs, themes, languages).
  - `haptics/patterns.ts` — 6 haptic pattern specs + 4-byte GATT payload encoder (`[patternId, intensityPct, stage, repeat]`) + synchronized `buildToneSchedule()` for earbud cues.
  - `i18n/translations.ts` — Complete EN & FIL dictionary.
  - `machines/effective-alert-output.ts` — Single-source pure `resolveEffectiveAlertOutput()` routing silent `lab_exam`, connected/disconnected wristband fallback, web vibration availability, and tab visibility.
  - `machines/escalation-engine.ts` — Escalation stages (`1 → 2 → 3`), multi-channel alert output routing, & tap-to-confirm handling.
  - `machines/session-machine.ts` — Mode timers, checkpoints, wellness breaks, independent Overnight `power_nap` (no pre-wake alerts, wake-time Stage 1 escalation) vs `stay_awake` check-ins, and midnight-safe `getNextScheduledAlert()`.
  - `machines/safety-net.ts` — Band disconnect (skipped in no-wristband modes), `<20%` battery, and `>45s` heartbeat timeout evaluator.
  - `machines/core.test.ts` (17 tests) & `machines/focus.test.ts` (9 tests) — Controlled-time unit tests for escalation, effective output, Power nap/Stay awake, midnight rollover, and safety net.
- `packages/ble/src/` (`@astewrist/ble`):
  - `transport.ts` — `HardwareTransport` interface + `ASTEWRIST_BLE_GATT` UUID constants.
  - The app starts disconnected. Safety Net uses a null disconnect timestamp for a never-connected band. Only a dropped link starts the disconnect timer.
  - `simulated-transport.ts` — `SimulatedBleTransport` (powers Demo Mode & tests through the same interface as real hardware).
  - `real-ble-transport.ts` — Phase 4 `react-native-ble-plx` stub.
  - `ble.test.ts` — 2 unit tests.
- `apps/mobile/` (`@astewrist/mobile`):
  - `app/` — Expo Router routes (**NOT** `src/app/`):
    - `welcome.tsx` — signed-out landing page. In-memory guestMode opens local routes without a cloud identity. Guest state resets before account attachment.
    - `login.tsx` — optional CvSU login, signup, resend and Forgot password. PasswordRecovery uses the existing /login recovery fragment with a separate memory-only session. Root Stack.Protected admits signed-in users and explicit guests to local screens. AsyncStorage remembers onboarding completion per user. The app and Edge Functions import the eligibility check from supabase/functions/_shared/cvsu.ts.
    - `(onboarding)/`: `intro.tsx`, `permissions.tsx`, `pair-band.tsx`, `buzz-patterns.tsx`.
    - `(tabs)/`: `home.tsx`, `session.tsx`, `study.tsx`, `log.tsx`, `settings.tsx`.
    - Modals & details: `active-session/[id].tsx`, `wristband-settings.tsx`, `laptop-cli.tsx` (dedicated CLI pairing, host revocation & test crash screen), `alerts/session-alert.tsx`, `alerts/safety-net.tsx`, `design-system.tsx`.
  - `src/components/tour/` — NavigationTourProvider wraps the tab layout. The overlay measures the current tab button relative to its frame and waits for focused `useTabReady()` signals. The auth and preferences slices use AsyncStorage `pabantay:navigation-tour:<user ID or guest>` for pending, skipped or completed status. Existing onboarding completion without a tour key suppresses automatic display for returning students.
  - `src/store/useAstewristStore.ts` — Zustand composition root for preferencesSlice, bleTransportSlice, sessionSlice, alertEngineSlice, cloudSyncSlice and demoSlice. runtime.ts owns per-store effects and account reset (hardware transport, escalation loop, session + `welcomePreviewMinutes`, `<600ms` rapid-tap duplicate-start guard, `endAndStartSession`, referentially stable `runSafetyNetCheck`, `resolveEffectiveAlertOutput` playback routing, jobs, logs, Supabase auth/sync/Realtime). Tested in `src/store/sessionGuards.test.ts`. Mode metadata lives in `src/store/sessionModes.ts`.
  - `src/services/supabase.ts`, `src/services/alertOutput.ts` (`getWebAlertCapabilities`, `getAlertOutputCopy`, `useEffectiveAlertOutput` with web `visibilitychange` cleanup), `src/services/haptics.ts` (output coordinator), `src/services/webVibration.ts` (browser requests, fallback and visibility handling), `src/services/audio-tones.web.ts` (Web Audio buffers rendered by earbud-synth.mjs with `onended`/disconnect cleanup), and `src/services/audio-tones.ts` (native `expo-audio` playback with 24 WAV cues in `assets/audio/tones/` from `scripts/generate-earbud-tones.mjs`; 9 ambient loops live in `assets/audio/ambience/`).
  - `src/components/`: `ui.tsx` re-exports focused modules under `ui/` (HeaderBell imports `day` from `journalCore.ts`, narrow `useJournalSelector` in `HeaderBellWithJournal`, UI-thread Reanimated `SegmentedControl`/`ProgressBar`/`HapticPulseBanner`, `useDelayedUnmount` fade-out `ToastBanner`, `ScreenScrollView` with `ref` forwarding, `SessionProgress`, `ListRow` press feedback, `>=44px` touch targets), `Disclosure.tsx` (web zero-reflow CSS Grid `.disclosure-panel` + native UI-thread Reanimated `useSharedValue`, shared by Home, Session, Settings, `AppGuide.tsx`, `InstallPrompt.web.tsx`), `LoadingSkeleton.tsx` (UI-thread Reanimated native pulse / CSS web pulse), `TabLoading.tsx` (`useDelayedUnmount` 150ms fade-out), `SessionReplaceModal.tsx` (`useDelayedUnmount` enter/exit modal), `ModeIcons.ts`, `DemoControlDeck.tsx` (lazy-gated in `_layout.tsx` via `DemoControlDeckGate` + `useDelayedUnmount` enter/exit sheet), `MobileFrame.tsx`, plus domain subfolders `admin/` (`AdminAccountDetails.tsx`, `AdminPdfFile.tsx`), `launch/` (`LaunchIntro.tsx`, `LaunchIntro.web.tsx`, `launchMotion.ts`, `launchMotion.test.ts`), and `legal/` (`Legal.tsx`, `legalCopy.ts`).
  - `src/theme/tokens.ts` — Light & Dark design tokens.
  - `src/theme/motionTokens.ts` & `src/theme/motion.ts` — Unified motion tokens (`MOTION_DURATION`, `MOTION_SPRING`, `MOTION_EASING`), `resolveDuration`, `useMotionDuration`, and `nextOverlayPhase`/`useDelayedUnmount` (10 unit tests in `motion.test.ts`); paired with `src/theme/controls.css` (zero-reflow `.disclosure-panel`, `75ms`/`150ms` tactile press, `blur(14px)` glass, enter/exit overlay & directional step keyframes, scoped `will-change: transform`, preserved theme `ViewTransition` rules).
  - `src/theme/changeTheme.ts` — Coordinates the root view transition with the browser theme-color meta tag. `public/index.html` declares paired dark/light `theme-color` tags + `color-scheme: dark light`; `_layout.tsx` collapses them to a single active tag on hydration so `syncBrowserThemeColor` tracks the active theme across both OS schemes. The root layout passes the mobile intro panel color on /intro, the canvas on other mobile pages and the desktop backdrop on large screens.
- `supabase/`:
  - `config.toml` — Edge Function JWT flags.
  - `migrations/0001_pabantay_schema.sql` — 8 `pabantay_*` tables, 13 indexes, RLS, Realtime.
  - `functions/pabantay-cli-pair/index.ts` — `create` (mint 6-digit code) & `exchange` (one-time swap for SHA-256-hashed `pbt_...` token).
  - `functions/pabantay-job-events/index.ts` — Accepts `pbt_...` or user JWT, upserts `pabantay_jobs`, inserts alerts/logs, broadcasts `cli_job_event` to `pabantay:user:<uid>`.
  - `functions/pabantay-heartbeat-sweep/index.ts` — Marks stale `>45s` running/finishing jobs `heartbeat_lost`.
- `packages/cli/` (`@astewrist/cli`)
  - `astewrist.mjs` implements pair, run and status. The `pabantay` alias and `~/.pabantay/config.json` (0600) preserve existing scripts and pairings.
- `commercial/` — Standalone 4K120 Remotion commercial pipeline: `src/` (`index.jsx`, `NapWatch.jsx`, `mix.cjs`, `narration.json`), `scripts/` (`capture-all.cjs`, `prepare.cjs`, `score.py`, `generate_narration.py`, `render-4k.cjs`), `public/`, and gitignored `out/`.
- `docs/` — The index in `README.md` links to `memory/`, `se1-papers/` (academic papers, diagrams and build scripts), `cross-device-sync-proposal.md`, `feedback-form.md` and `archive/` (UX review PDF, prompt and verification report).
- `logos/` — Final A2 Braces SVG brand masters (`*.svg`) and raster/GIF exports (`exports/`).

## BLE GATT Contract (`ASTEWRIST_BLE_GATT`)
- `SERVICE_UUID`: `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- `HAPTIC_CMD_CHAR_UUID`: `6e400002-b5a3-f393-e0a9-e50e24dcca9e`
- `TAP_EVENT_CHAR_UUID`: `6e400003-b5a3-f393-e0a9-e50e24dcca9e`
- `BATTERY_SERVICE_UUID`: `0000180f-0000-1000-8000-00805f9b34fb`
- `BATTERY_LEVEL_CHAR_UUID`: `00002a19-0000-1000-8000-00805f9b34fb`

## Phase 3 CLI Contract
- Local Node 22 workspace in `packages/cli` supports pair, run and status. Starts a child directly, reports start, 15-second heartbeats and terminal state without arguments or output. Uses a per-user config with mode 0600 on POSIX. See the package README.
- Endpoints:
  - Pair: `POST https://ginpooevqszyhvwvnqct.supabase.co/functions/v1/pabantay-cli-pair`
  - Events: `POST https://ginpooevqszyhvwvnqct.supabase.co/functions/v1/pabantay-job-events` (`Authorization: Bearer pbt_...`)
- Event types: `started`, `progress`, `heartbeat`, `finishing`, `completed`, `crashed`, `heartbeat_lost`.

### Launch screen
- The root layout shares a ref to the focused AppHeader via LaunchTarget. The header reserves the logo space until the intro hands off. `src/components/launch/launchMotion.ts` calculates translation and scale from the measured window rectangles. Web uses the Web Animations API and native uses Reanimated. The first route stays stationary. Headerless onboarding, unavailable targets and reduced motion use a fade.
- Web starts in `public/index.html`. `src/components/launch/LaunchIntro.web.tsx` dismisses the intro once initial auth, fonts and animation settle. Web switches between `public/launch-braces.png` and `public/launch-braces-light.png` according to the root theme. Both use `public/launch-asterisk.png`. The root layout also updates the favicon. The commercial uses the navy layers. The manifest links to the 192 and 512 px icons plus the padded 512 px maskable icon.
- `public/index.html` captures Android install offers before the app mounts. `InstallPrompt.web.tsx` shares the deferred event between Home and Settings, tracks standalone and installed state, and stores a browser-local dismissal time. Native renders nothing.
- Native uses `expo-splash-screen` in app.json followed by `src/components/launch/LaunchIntro.tsx`, which animates the watch and asterisk layers of `BrandMark` with Reanimated. The root layout owns the intro so navigation never replays it. `BrandMark` in `src/components/ui.tsx` uses react-native-svg and the app theme for page headers, welcome, onboarding, the install prompt and admin drawer.

## Reviewer
- The center tab at `/(tabs)/study` shares `ReviewerLibrary.tsx` (2-segment `Subjects` | `Practice & Tools` hub) with the `/reviewer` stack screen; `active-session/[id].tsx` and `learning.tsx` empty states navigate to `/(tabs)/study` to avoid stacking duplicate `/reviewer` library instances.
- The reviewer mode `games` opens Arcade.tsx. The optional game parameter selects a board. games.ts builds rounds from decks and scenarios.ts uses primary lesson IDs. BossBattle.tsx manages a separate queue of unresolved cards. Journal.gameBest tracks best percentages by game and lesson. Word Forge, Letter Rescue, Concept Hunt and boss attacks update individual card marks. Shield repairs do not grade cards again.
- `apps/mobile/app/reviewer.tsx` uses `useJournalSelector` for narrow saved-state subscriptions and accepts `course`, `lesson` (primary PDF ID or `all`), `mode`, and `retryMissed=1` (`RetryMissedStudy`). Ordered checkpoints live in `lessons.ts`. `decks.ts` precomputes `cardsBySubject`/`lessonsBySubject`, exports read-only `accepted` aliases, and links questions to stable `src/reviewer/catalog.json` IDs. `src/reviewer/search.ts` builds a lazily-initialized cached normalized index for `searchStudyLibrary` (exact-first ranking, grouped `LessonSearchHit` with `practiceParams`, zero un-typed answer leakage). `src/reviewer/swipeMath.ts` provides bounded resistance and velocity checks for `SwipeCard.tsx` using Gesture Handler 3.3 and Reanimated. `Study.tsx` keeps the scroll view mounted, docks graded actions outside it and isolates the exam clock.
- `sessionPreset` carries an optional revision-scoped name and duration draft. `src/learning/MiniTimer.tsx` isolates countdown ticks. `SessionCompletion.tsx` shares the checkmark and final alert acknowledgement with `active-session/[id].tsx`, which reads the journal run by route ID. `pendingSessionEnd` matches unresolved session alerts for the completed current ID with the `-end` suffix.
- `src/learning/journalCore.ts` holds zero-deck lightweight types/helpers (`empty`, `day`, `percent`, `key`, optional `Result.lessonId`), decoupling `Journal.tsx` (which exports `useJournalSelector<T>`) and `ui.tsx` from `decks.ts`. `src/learning/model.ts` adds `lessonProgress`, `missedReviewStatus`, `recommendNextActivity` (`5|10|15|30|60` buckets), and `summarizeQuizOutcome` (verified by 15 tests in `model.test.ts`). `Dashboard.tsx` (with UI-thread Reanimated `Ring` via `createAnimatedComponent(Circle)` + `useAnimatedProps`) & `DailyBrief.tsx` subscribe to minute-granular elapsed time (`Math.floor(elapsedSec / 60)`), while `home.tsx`, `session.tsx`, and `active-session/[id].tsx` isolate 1-second countdowns into leaf components.
- `docs/cross-device-sync-proposal.md` documents the signed-in sync design (`pabantay_study_marks`, `pabantay_study_bookmarks`, `pabantay_study_resume`, RLS/CvSU auth, guest/sign-out isolation, offline merge & non-destructive local migration; no live DB edits).
- `LibraryAccess` checks or requests access via pabantay_pdf_status for lessons, study sources and tutor. After checking the verified session and approval, pabantay-reviewer-pdf returns dynamically watermarked inline PDF bytes with Cache-Control: no-store. No signed Storage URL is issued. The dashboard returns pdfRequests via the guarded summary. pabantay_pdf_decide validates the same admin and expected state, storing the deciding user and timestamp.
- `app/learning.tsx` hosts tools, planner, profile, the app guide (page=tour), notifications and study routes. `src/learning/Journal.tsx` scopes AsyncStorage to the signed-in user. Guest journals are temporary. Stable keys use lecture ID and question text. There is one active review snapshot.
- `scripts/offline.mjs` generates the production web service worker from a public asset allowlist. No private PDFs or account responses enter this cache. The tutor searches bundled and imported cards locally.
- `src/services/browserBand.ts` provides optional Web Bluetooth pairing. Tap bytes 1/2 and a zero-intensity stop frame need device confirmation. The native BLE transport remains a stub.

## Exam builder
- The protected /exam route uses src/exam for generation, custom editing, SVG diagrams, play and scoring. Optional Journal.papers and Journal.examAttempt use existing per-account device storage and remain separate from Journal.saved.
- Finish records the score in Journal.results. Attempted questions mapped to a single original card also update spaced review marks. Edited, grouped and visual questions do not modify original card marks. The timer stores an absolute deadline. No PDF files or cloud writes are required.

## Admin dashboard
The main login routes verified CvSU users through the student store. Faculty admin and non-university logins use an isolated memory-only client and require a confirmed user, the server-assigned pabantay_admin role and a successful dashboard RPC before /admin opens (`AdminDrawer` uses `useDelayedUnmount` for enter/exit slide + backdrop fade). Direct visits without a session redirect to /login. Registration and student recovery remain CvSU-only. Blur, sign-out or ten minutes without a successful refresh clears the screen. The authenticated-only pabantay_admin_dashboard RPC checks admin membership (pinned Auth ID before 0008), confirmed email, app metadata, password method and current session. It returns totals and a read-only directory with email, name, verification or restriction status and last Auth sign-in. Includes the admin, Astewrist profiles and CvSU signups with the self-reported pabantay_signup marker. The marker grants no access. Older signups without profiles or markers cannot be attributed.

Account cards call pabantay_admin_account on demand. The RPC verifies the caller through the internal admin summary and checks exact directory membership before loading profile dates, course, PDF state, counts and the 50 most recent synced records. The timeline includes current record snapshots alongside log events and is not an exhaustive audit trail. The account timeline also includes requested PDF filenames and server-recorded PDF delivery. The PDF queue shows five recent deliveries per account. The catalog maps each filename to the title and part. Admin views exclude synced study rows.

## Local hardening (2026-12-23)
- `notificationPlan.ts` derives dated checkpoints and final wake/completion from the session machine. The native sessionNotifications hook serializes replacement and cancellation of app-owned requests. Exams always use sound-free content and the quiet channel. Native OS permissions, exact alarm access and device settings affect delivery. Web uses a no-op and visible-tab guidance.
- `Journal.tsx` starts `studySync.ts` only for a signed-in non-guest with the feature flag. `syncMerge.ts` keeps cumulative per-device counters and tombstone timestamps in the per-user journal alongside data for atomic offline persistence. The separate sync-meta key holds the last success time. Pull on startup, foreground, edits and every minute. Compare-and-swap via 0008 serializes competing changes. Per-device acknowledgements prevent replaying retries. Resume conflicts need explicit choice. Logout aborts requests and clears volatile state.
- `_shared/http.ts` applies origin and method checks. 0008 adds service-only quota and admin tables, verified-owner RLS on three study tables, snapshot and delta RPCs and the Find Wristband pattern. CLI honors ASTEWRIST_API_URL, saves the paired events endpoint and retries terminal events. Web Bluetooth permits null telemetry and retries a write once.
