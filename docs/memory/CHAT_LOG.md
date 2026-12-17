# Pabantay — Conversation & Decision Log

> **Reverse-chronological (newest at top).** Read only the top ~50–60 lines when starting a new chat to minimize token consumption. Keep each entry to 4–8 short bullets.

---

## 2026-12-17 — Skeleton loading
- Added shared LoadingSkeleton for Home gear, My Gear, Activity Log, Settings, password recovery and Reviewer PDF buttons. The reserved PDF tab shows a themed page placeholder.
- Tracked snapshot and pairing requests separately in usePabantayStore. Guest and local lesson screens stay instant.
- Verified delayed mocked cloud, pairing, password recovery and PDF signing in phone-width Chrome, including theme switching, aria-busy and reduced motion.
- All 46 tests, lint, typecheck and web build passed. Local changes on feat/student-reviewer-and-auth.

## 2026-12-17 — Git handoff
- Checked pending changes on feat/auth-and-mobile-ui.
- Suggested feat/student-reviewer-and-auth for the combined reviewer, account and branding changes.
- Verified the stage-all dry run excludes private PDFs, local environment and generated web output.
- Left branch creation, staging, commit and push to the user.

## 2026-12-17 — Lesson activities across all seven subjects
- Organized 61 PDFs into 56 lesson groups in lessons.ts and decks.ts, preserving source numbering and attaching five combined or alternate PDFs.
- Added 459 original checkpoints and retained the 56 existing prompts for quizzes and flashcards. Page ranges are study guides, with no claim of exhaustive coverage of each slide.
- Updated reviewer.tsx, Study.tsx, Matching.tsx and EN/FIL strings for lesson selection, guided reflection, typed answers, hints and matching retries.
- Passed 46 tests, typecheck, lint and web export. Phone-width Chrome checks covered five modes, lesson search, whole-subject study, light and dark themes and mocked private PDF opening. Local only.

## 2026-12-17 — CLI light mode
- Fixed the hardcoded dark panel in Settings → Connect Laptop CLI and the Build session command input.
- Added a shared code surface color and used themed pairing and command text.
- Verified dark → light → dark switching and the light Build input in Chrome at phone width.
- Passed 43 tests, lint, typecheck and web export. Local changes only.


## 2026-12-17 — Reviewer on Start Session
- Shared ReviewerShortcut between Home and Start Session above the session name field.
- Kept the four mode choices unchanged.
- Chrome at 375px returned to the draft with its name, Quiz/Exam and 25m intact.
- Passed 43 tests, lint, typecheck and web export. Local changes only.


## 2026-12-17 — Home Reviewer shortcut
- Fixed the book icon touching the card edge by reusing the Home grouped-card spacing and 36px icon tile.
- Shortened the English subtitle so it fits the reference width.
- Checked Chrome at 320px and 402px in light and dark modes and opened the Reviewer.
- Passed 43 tests, typecheck, lint and web export. Local changes only.


## 2026-12-17 — Third Year · Second Semester Reviewer
- User selected flashcards, quizzes and private Supabase PDFs for verified CvSU accounts. Added Home shortcut, protected reviewer route, catalog, study controls and tests.
- 56 questions across seven subjects with explanations, source links and missed-question retries. Guests can study without PDF access.
- Created private pabantay_reviewer storage, applied 0003 directly. Uploaded 61 PDF titles as 62 objects, verified by downloading and comparing bytes. Ignored the original folder in Git.
- Verified anonymous access denial and a temporary PDF link. Chrome passed study controls and a mocked signed-in PDF flow. Real student login untested.
- Passed 43 tests, lint, typecheck and web/Android exports. Web app not deployed.


## 2026-12-17 — Landing page and optional guest access
- Added /welcome after launch, with Log in, Create account and Skip for now. Skip also appears on both account forms.
- Guest mode enables local timers, gear and demo controls. Guest state clears on login or reload. Removed automatic gear upload on empty account hydration.
- Fixed a blank screen by letting the stack register the next screens before redirecting. Returning users still bypass the landing page.
- Chrome phone viewport checks covered Skip from all three screens, Settings login, signup, session restoration, logout and password reset with mocked auth. All 34 tests, lint, typecheck and web export passed.
- No deployment. Exclude the unrelated untracked school directory when staging.


## 2026-12-17 — Forgot password
- Added English and Filipino reset requests from login, CvSU validation, cooldown and matching new password fields.
- Reused the approved /login callback with an isolated, nonpersistent Supabase client. A reset link never starts normal cloud sync.
- Mocked Chrome verified same-tab and new-tab recovery, blocked invalid domains and expired links, mismatched passwords, update and login return.
- Passed 34 tests, typecheck, lint and web export. No real recovery emails or password changes. Web deployment pending.


## 2026-12-17 — Require authentication at startup
- Root Expo Router guards keep all app routes and demo controls behind verified CvSU login. Removed the login back button and the redundant onboarding login option.
- Wait for initial session restoration before dismissing the intro. AsyncStorage remembers completed onboarding by account on this device.
- Stop active playback, unsubscribe and reset gear, logs and session state on logout or account change. Logout applies to this device.
- Chrome phone viewport with mocked auth passed root and direct link checks, signup, resend, login, Skip, restored Home, logout and Back. Passed 33 tests, typecheck, lint and web export.
- Changes local. Real inbox and physical phone checks pending.


## 2026-12-17 — CvSU accounts and email confirmation
- Login, signup and resend require the exact @cvsu.edu.ph domain. Restored sessions require confirmed university email. Added EN/FIL instructions and resend with cooldown.
- Found localhost as the shared default. Added only the approved production /login URL and verified confirmation remains enabled.
- Applied 0002 directly to the eight Pabantay tables. Verified restrictive policies and deployed the two user-facing Edge Functions with verified account checks.
- Local PostgreSQL tests checked ownership and blocked non-CvSU reads and writes. All 33 tests, typecheck, lint, web build and mocked Chrome auth flow passed.
- No real email sent. Web changes await merge and production deployment. Check custom SMTP for external delivery.


## 2026-12-17 — Default to navy dark
- Set dark as the store default and missing profile theme fallback. Kept explicit light preferences.
- Matched the HTML shell, launch animation, manifest and preview GIF to midnight navy.
- Chrome phone viewport verified dark launch under both system schemes and toggling light and back to dark.
- Passed 21 tests, typecheck, lint and web export.


## 2026-12-17 — Navy brand and animated mark
- Updated all five SVG sources, PNG exports, web and native icons, and manifest to navy and blue.
- Web CSS and native Reanimated share five launch layers. The prompt appears, cursor blinks once and signal arcs rise in sequence.
- Chrome frame checks caught a reduced-motion specificity issue. After correction the test counted zero entrance animations with reduced motion, six otherwise. Both reached onboarding.
- Added a looping preview GIF to logos. Passed 21 tests, typecheck, lint and web/Android exports. Physical Android testing pending.


## 2026-12-17 — Launch artwork and intro
- The original PNG was 1024px, but the exported favicon topped out at 48px.
- Added web manifest, PNG icons and an HTML intro that starts before JavaScript loads.
- Added a native Reanimated intro in the root layout. Both respect reduced motion.
- Passed 21 tests, typecheck, lint, web export and Android bundle export. Chrome at 3× loaded 512px artwork and reached onboarding with both motion settings.
- Physical Android launch and deployment pending.

## 2026-12-17 — Production deployment timing
- Verified PR #9 merge bad75a6 completed on Vercel in about 2m 13s from clone.
- No previous build cache was available. npm installed 619 packages in 37s.
- Expo bundled 1,123 modules in 80s. Deployment took about 3s.
- Confirmed production serves the login route and guest prompt. No configuration changes.

## 2026-12-17 — Git handoff
- Suggested `feat/auth-and-mobile-ui` for account access and mobile UI changes.
- Checked Git status on main and confirmed the new login route is untracked.
- Verified Git ignores mobile .env, dist output and .expo settings.
- Flagged the existing tsconfig include changes for review. No staging, commit or push.

## 2026-12-17 — Signup deployment readiness
- Read-only checks confirmed the live Vercel bundle and local build target the same Supabase project. Email signup enabled with confirmation required.
- Local signup screen is untracked. No real account, confirmation email, authenticated database write or deployment performed.
- Cloud writes cover initial profile, added tags, activity and session starts. Preference edits and session completion are incomplete. Some write errors go unchecked.
- Found a shared-device issue: in-memory tags and logs survive logout and may transfer to the next account. No app changes.

## 2026-12-17 — Guest profile in Settings
- Removed the default name, initials, course and Local Demo account badge. Guests now see a localized signup invitation and secondary login action.
- Settings opens /login?mode=signup for account creation. Cleared identity on sign-out and guarded delayed profile responses. Existing cloud records unchanged.
- Verified both themes, signup routing, login, account display and logout in Chrome using simulated Supabase responses.
- Passed 21 tests, changed-file lint, typecheck and web build.

## 2026-12-17 — Unpaired wristband and empty dashboard
- Removed the preconnected simulator, sample session, gear and logs at launch. Legacy sample tag IDs are filtered locally without deleting cloud data.
- Home and alert screens show disconnected or empty states. Wristband readings and tap actions require a link. Phone and earbuds remain independent.
- Added Demo → Load sample tags. Safety Net distinguishes an unpaired band from an interrupted link and ignores stale battery readings.
- Passed 21 tests, lint, typecheck and web build. Chrome checked 75 simulated idle seconds, empty alerts, connect/disconnect and phone-only setup. BLE hardware remains simulated.

## 2026-12-16 — Android browser vibration
- User reported no buzz for tests or live alerts. Previous UI claimed success even for rejected requests.
- Added a direct 600ms test, status messages, single-pulse fallback and repeating-alert resume on tab return. Removed redundant web cancels and audio wait.
- Added webVibration.ts and five Vitest checks. Updated haptics, store, alert banner, onboarding, settings and translations.
- Passed 20 tests, typecheck, lint and web build. Chrome with simulated vibration verified tap, blocked state, repeating alarm and cancellation. Physical Android motor unverified.

## 2026-12-16 — Custom session names
- Replaced default titles in the Start Session form with a muted EN/FIL placeholder.
- Require a nonblank name, retain it across mode changes and clear after starting. Home quick starts unchanged.
- Verified placeholder colors in both themes, validation, mode changes and active title in Chrome.
- Passed lint, 15 tests, typecheck and production web export.

## 2026-12-16 — Restore four session cards
- Restored Deep Work as the first and default choice alongside Quiz/Exam, Overnight and Build.
- Updated the shared Home list, Start Session grid, onboarding and EN/FIL text.
- Verified the 2×2 grid in Chrome at 320, 375 and 892px, all four presets and launching Deep Work.
- Passed lint, 15 tests, typecheck and web export.

## 2026-12-16 — Three selectable session modes
- Home and Start Session share Quiz/Exam, Overnight and Build. Start Session uses full-width rows and defaults to Quiz/Exam (90 minutes).
- Updated onboarding, active labels, demo copy and EN/FIL translations. Kept legacy session IDs compatible.
- Chrome checked the three options, durations, Build command field and active label at 375px.
- Passed 15 tests, typecheck, changed-file lint and production web export.

## 2026-12-16 — My Gear walkthrough
- Explained guarded vs nearby counts, signal levels, and the two guard modes.
- Distinguished the SSH heartbeat alert from laptop proximity.
- Checked My Gear, tag actions, store and proximity rules. Demo Too far fast-forwards the grace period.
- Documentation only. No app changes or tests needed.

## 2026-12-16 — Home theme follow-up
- Reproduced delayed header and Quick session colors with the previous HTML styles in development.
- Moved transitions from public/index.html into src/theme/controls.css with a type declaration and root layout import. App-scoped rules override the old styles.
- Chrome verified first-frame Home colors with current and prior shell styles on Metro, plus production Home and Settings.
- 15 tests, typecheck, layout lint and web export passed. Physical device untested.

## 2026-12-16 — Theme timing
- Removed delayed web button colors and switch transitions in public/index.html. Kept tap feedback.
- Root layout now sets browser colors before paint. Store respects manual choices during cloud refresh.
- Chrome checks passed for 16 rapid toggles across header and Settings at 892px and 375px widths, including first-frame colors and switch state.
- All 15 tests, typecheck and web export passed. No physical phone tested.

## 2026-12-16 — Optional login
- Added a shared /login screen from intro and Settings using existing Supabase auth, EN/FIL labels and both themes. Kept guest access.
- Login opens Home from intro or returns to Settings. Added inline errors and signup confirmation guidance.
- Profile initialization now skips existing profiles to preserve preferences.
- Passed 15 tests, typecheck, web build and isolated Chrome checks with mocked authentication. Initial dummy requests reached Supabase and were rejected. No account created. Physical phone QA pending.

## 2026-12-16 — Local startup
- Explained how to start Pabantay locally from the workspace root.
- Checked web and Expo Go scripts against the README and package manifests.
- Confirmed Node v22.22.1, Expo binary and mobile environment file are present. Server not launched.
- Refreshed the local branch and quick commands in CURRENT_STATE.md. No app changes.

## 2026-12-16 — Cross-Tool Memory Handoff for ChatGPT (`CHATGPT_HANDOFF.md`)
- **Request:** User asked to save the full Antigravity conversation history, project decisions, and current state so ChatGPT knows everything when switching tools.
- **Action:** Created `docs/memory/CHATGPT_HANDOFF.md` with a copy-pasteable ChatGPT starter prompt, product spec, complete chronological Antigravity history (Phase 0–2 + UI redesigns + Phone Vibration & Earbuds Toot PR #7), git/branch snapshot (`origin/main` at `07f634f`, local branch `feat/phone-vibrate-earbuds-toot` at `b8a372b`), file map, known quirks, and Phase 3/4 roadmap.
- **Sync:** Updated `docs/memory/CURRENT_STATE.md` (`2026-12-16`); kept strictly free of secrets/tokens and left uncommitted per manual-commit guardrail.

## 2026-12-14 — No-Wristband Alert Output Modes: Phone Vibration & Earbuds Toot
- **Core Domain & Engines (`@pabantay/core`):** Added `AlertOutputMode` (`wristband` | `phone_vibrate` | `earbuds_tone` | `phone_and_earbuds`) and `AlertToneStyle` (`soft_toot` | `crisp_beep` | `low_hum`), synchronized `buildToneSchedule()` mapping all 6 `waveformsMs` + 3 escalation stages to rhythmic audio pulses, no-wristband routing in `escalation-engine.ts` (including mid-alert output switching and pattern-aware fallback), no-wristband awareness in `safety-net.ts`, EN/FIL translations, and 3 new Vitest unit tests (15/15 passing).
- **Phone Vibration & Earbuds Audio (`apps/mobile`):** Built waveform-accurate looping vibration in `apps/mobile/src/services/haptics.ts` (Android `Vibration.vibrate` patterns, iOS timed Taptic Engine bursts, Web `navigator.vibrate`), real-time Web Audio API synthesizer in `src/services/audio-tones.web.ts` (zero web WAV bloat, 2nd harmonic warmth + 24Hz low-hum vibrato), and native `expo-audio` (`~58.0.12`) playback in `src/services/audio-tones.ts` with `duckOthers` + `playsInSilentMode` backed by 24 compact deterministic WAV cues (`scripts/generate-earbud-tones.mjs` → `apps/mobile/assets/audio/`).
- **Store & UI Integration:** Added `alertOutputMode`, `toneStyle`, `earbudsVolumePct`, and `localPlayback` to `usePabantayStore.ts`; upgraded `HapticPulseBanner` to animate Phone/Earbuds cues live; expanded `wristband-settings.tsx` into the Alert Output & Wristband hub with Stage 1/2/3 pattern previews; added no-wristband options in onboarding (`pair-band.tsx`, `buzz-patterns.tsx`), Settings, Home, Active Session, Session/Gear/Safety Net alerts, and a quick output switcher in `DemoControlDeck.tsx`.
- **Verification:** `npm test` (15/15), `npm run typecheck` (0 errors across all 3 workspaces), and `npm run build:web` (24 bundles, 74 assets with 0 WAV bloat on web) all passed; left uncommitted per manual-commit guardrail.

## 2026-12-14 — UI Polish: Transparent Dark Logo & Removed Indicator Dots
- **Dark Mode Logo Fix:** Converted `apps/mobile/assets/pabantay_dark.png` and `logos/pabantay_dark.png` from opaque `#0B1F2A` RGB PNG to color-decontaminated transparent RGBA (`800×800`, zero dark-teal halo) and kept the matching rounded `148×148` `#0A1224` emblem box in `apps/mobile/app/(onboarding)/intro.tsx` so Light and Navy Dark modes have identical card framing.
- **Indicator Dots Removed:** Removed `demoDot`, `pillDot` (from `StatusPill`), `bellBadge` (active alerts now tint the bell button warm amber), and `hapticPulseDot` (replaced with pulsing `Ionicons` pulse icon) in `apps/mobile/src/components/ui.tsx`; replaced radio dots in `OptionCard` and `session.tsx` with checkmarks, timeline dots in `log.tsx` with tinted semantic icon tiles, pagination dots in `intro.tsx` with thin horizontal progress bars, and `•` bullets in `safety-net.tsx` with check icons.
- **Verification:** `npm test` (12/12), `npm run typecheck` (0 errors), and `npm run build:web` passed; left uncommitted per manual-commit guardrail.

## 2026-12-14 — Full UI Optimization & Midnight Navy Dark Mode Redesign
- **Inspiration & Direction:** Inspected the Figma *Mobile Apps – Prototyping Kit* via the Figma plugin (`Styles`, `Templates`, `About`) and locked in user preferences: Royal/Navy Blue accents with Pabantay Amber reserved for haptic/alert highlights, deep Midnight Navy Dark Mode (`#0A1224` canvas / `#111C36` surfaces), Light Mode default + quick header & Settings toggle, and `Inter` + `JetBrains Mono` typography.
- **Design System & Shared Kit:** Installed `@expo-google-fonts/inter`, upgraded `apps/mobile/src/theme/tokens.ts` (`LIGHT_THEME` + Navy `DARK_THEME`, `RADII` 12px buttons / 16px flat cards, Figma `TYPE` scale), synced `apps/mobile/public/index.html` & `app/_layout.tsx` web/PWA chrome, and rebuilt `apps/mobile/src/components/ui.tsx` with `SectionHeader`, `ListRow`, `HairlineDivider`, `OptionCard`, `SegmentedControl`, and header Light/Dark toggle.
- **Full-App Screen Redesign & PR #3 Merge:** Refactored all 5 tabs, 5 onboarding screens, Active Session, Gear Detail, Wristband Settings, Design System showcase, 3 Alert screens, and `DemoControlDeck`, then resolved merge conflicts with `origin/main` (PR #3) while preserving all `mobile-native` responsiveness fixes (`KeyboardAvoidingView`, narrow-screen wrapping, `selectable` codes/logs, compact/short viewport layouts, ≥44px touch targets).
- **Verification:** `npm test` (12/12 passing), `npm run typecheck` (0 errors across all workspaces), and `npm run build:web` (24 bundles + 74 assets including `Inter` fonts) all passed. Merge resolved and left uncommitted per manual-commit guardrail.

## 2026-12-14 — Installed `mobile-native` Skill & Fixed Mobile UI Responsiveness
- **Skill Installed:** Downloaded `emilkowalski/skills` `skills/mobile-native/SKILL.md` into workspace `.agents/skills/mobile-native/SKILL.md`.
- **Mobile-Native Web Platform Layer:** Added custom `apps/mobile/public/index.html` (`viewport-fit=cover`, `interactive-widget=resizes-content`, `100dvh`, `-webkit-tap-highlight-color: transparent`, `-webkit-text-size-adjust: 100%`, `overscroll-behavior: none`/`contain`, 16px inputs, `touch-action: manipulation`, non-selectable controls, `@media (hover: hover) and (pointer: fine)` hover gating, light/dark `theme-color` + `color-scheme`) and wired live in-app theme-color/background sync in `app/_layout.tsx`.
- **Layout & Safe-Area Fixes:** Added `src/theme/responsive.ts` (`useResponsiveLayout`, `webDataSet`, `nativePressStyle`); fixed `MobileFrame` landscape clipping (`width >= 768 && height >= 640` instead of `width > 560` with `Math.max(660, ...)`), moved top safe-area painting into `AppHeader`, and added bottom safe-area insets across `(tabs)/_layout.tsx`, `DemoControlDeck`, `intro.tsx` footer, and standalone screens via `ScreenScrollView`.
- **Narrow-Screen & Input Fixes:** Raised all `TextInput`s to 16px + keyboard hints + `KeyboardAvoidingView`, stacked `$ pabantay run` CLI input vertically, made Quick Actions 2×2 on compact phones (`<390px`), wrapped paired buttons/badges/cards cleanly across all 17 screens, raised sub-44px controls to ≥44px touch targets, and marked CLI commands/codes/logs selectable.
- **Verification:** `npm test` (12/12), `npm run typecheck` (0 errors), and `npm run build:web` (24 bundles, custom 5.2KB `dist/index.html`) passed; merged via PR #3 (`42d0f97`).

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
