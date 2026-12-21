# Astewrist — Current State

> **Read this file FIRST at the start of every conversation.** Kept intentionally compact (<90 lines) for minimal token usage.
> Last Updated: 2026-12-22

## Status Summary
- **Project:** **Astewrist** — CS student capstone project (Expo mobile/web app + BLE haptic band simulator + Supabase realtime backend + local CLI wrapper).
- **Repo:** `https://github.com/Gianeuz/Astewrist.git` (local `/home/gianeuz/Documents/astewrist`; `origin/main` at `3e52d02` includes the UX review and PDF via PR #22).
- **Live Production Web App:** `https://pabantay.vercel.app` (Vercel project `astewrist`, auto-deploys from `main`).
- **Cloud Backend:** Supabase project `ginpooevqszyhvwvnqct` (`pabantay_*` tables + 4 active Edge Functions).

## Roadmap Progress
- **UX & layout redesign (local)** — Decluttered Home to 4 sections (Dashboard with inline Alert Output pill, expandable focus goal and labeled Daily Insight & Tasks row; conditional lapse/off warning; solid blue active session hero + unified study/exam Resume; Quick Session Modes carousel; removed floating FAB and duplicate cards). Header bell shows an actionable badge and opens an inbox (alerts, deadlines, due cards, link to Activity Log); Activity Log groups entries by Today/Yesterday/Earlier. Reviewer uses a 2-segment hub (`Subjects` above the fold with instant lesson/subject search; `Practice & Tools` separating Quick Mock Exam from Custom Exam Builder, Games, Review Queue and Workspace), compact Course action bar, 2×2 Core Study grid and elevated Lecture PDFs. Start Session shows an active-session top card, orders Mode → Duration → Name + quick-fill chips → collapsed Focus & Alert Options; Active Session defaults to `Armed` and hides demo triggers in a collapsed Simulator Controls panel when Demo Mode is on. Settings keeps one Alert Output row, moves CLI pairing to `/laptop-cli`, and collapses Capstone & Developer Tools. Onboarding Step 2 leads with alert channel selection.
- Earbuds Chime defaults to Soft Chime. Clear Ping and Deep Pulse use the same renderer on web and in generated native WAVs. Existing style IDs are unchanged.
- Light mode uses an outlined circular back button in the shared header.
- Home keeps ASTEWRIST. Other tab headers match their localized tab labels.
- The web theme button and notification bell stay transparent on press. Theme transitions animate switches on the active tab only. Reduced motion skips the slide.
- **Daily Insight (local)** — Promoted from Home’s floating FAB into a labeled `Daily Insight & Tasks` row inside the Home Dashboard card (with pending tasks, deadlines and due-card summary) and inline expandable focus goal picker. Opens the time-aware summary at `/learning?page=brief`. The header bell sits beside the theme toggle with an actionable indicator dot.
- Pomodoro and sound dropdowns share Daily Insight’s animation and respect reduced motion.
- Quick session cards open a fresh setup form with the chosen mode and a required blank name.
- Reviewer scrolls MATH 4 clear of the floating navigation bar on web.
- Reviewer exam banner uses solid blue (#2857DB) and SVG rotate transforms with explicit pivots to avoid the React DOM transform-origin warning.
- Header logos rotate the star 120° during theme switches and respect reduced motion.
- Notification titles are black in light mode. Blue dots identify unread items.
- **Launch animation (local)** — The wordmark and star enter together at 140 ms. The two-second intro includes a 240° turn over 1360 ms and a 500 ms slide. The watch slides from the center to the measured header logo on startup. Welcome shares Home’s upper-left position. Reduced motion and headerless onboarding skip the slide.
- Settings preference icons and Home Core protection icons share primary blue and primarySoft tiles across output modes.
- **Mobile browser theme (local)** — The status bar color requested from Chrome follows the visible theme fade. Verified in emulated mobile Chrome. Physical Android rendering remains unverified.
- **Onboarding (local)** — All three intro slides use two solid panels. The top uses primarySoft and the bottom uses canvas. The logo tile uses canvas with no border. The mobile browser color follows the top. The EN and FIL switch supports web dragging and taps. The tagline sits beneath ASTEWRIST in the logo area.
- **Final logo (local)** — A2 Braces keeps a navy dial and white star in both themes. The tile and band adapt to the theme. The watch occupies 70% of the tile height. SVG masters are `logos/astewrist_app_icon.svg` and `logos/astewrist_app_icon_light.svg`. Installed icons retain navy branding.
- **Mock exams (local)** — Mixed, Subject and Lesson modes with question counts based on available prompts.
- **Lesson games (local)** — Six puzzles, Lesson Quest and Boss Battle cover seven subjects and 56 lessons. Includes 224 sorting examples, hints, retries, stars and local best scores.
- [x] **Architecture & Plan** — Approved; diagrams & specs captured in `docs/memory/`.
- [x] **Phase 0: Monorepo, `@astewrist/core` & `@astewrist/ble`** — Domain schemas (including `AlertOutputMode` & `AlertToneStyle`), 6 haptic patterns + 4-byte GATT encoder + synchronized earbud `buildToneSchedule`, EN/FIL translations, 3 state machines (with no-wristband Phone/Earbuds routing & Safety Net support), `HardwareTransport` + `SimulatedBleTransport` + Phase 4 stub.
- [x] **Phase 1: Expo Mobile & Web App (`apps/mobile`)** — Onboarding (4 screens, including no-wristband Phone Vibration & Earbuds Chime setup), 5-tab navigation (`Home`, `Start Session`, `Reviewer`, `Activity Log`, `Settings`), detail/alert screens, Alert Output & Wristband hub (BLE Band / Phone Vibration / Earbuds Chime / Phone + Earbuds, Web Audio API synth + native `expo-audio` ducking cues), Figma Prototyping Kit-inspired Light Mode + Midnight Navy Dark Mode (`#0A1224` / `#111C36`), quick header Light/Dark toggle, `Inter` + `JetBrains Mono`, EN/FIL toggle, custom brand logos, Pitch/Demo Control Deck, and `mobile-native` web platform baseline + responsive layout pass.
- [x] **Phase 2: Supabase Backend & Realtime Sync** — 8 `pabantay_*` tables + RLS + Realtime publications, 3 Edge Functions (`pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`), mobile auth/sync/webhook integration, Vercel web deployment.
- [ ] **Phase 3 (local)** — Node CLI pair/run/status mock tested directly with Node 22. Settings now includes a bilingual Windows, macOS and Linux laptop guide and hides expired pairing commands. Live pairing, notify/demo and richer progress reporting remain.
- [ ] **Phase 4: Real BLE Hardware** — Expo Dev Build + `react-native-ble-plx` ESP32/nRF52 integration in `packages/ble/src/real-ble-transport.ts`.

- **Reviewer:** The center Reviewer tab and the Home shortcut share the library for seven third-year second-semester subjects. 56 lesson groups, 459 guided checkpoints, 515 flashcard and quiz prompts, typed recall, matching and 61 lecture PDFs. Private Storage requires per-student admin approval. Watermark details moved to Privacy Policy locally. Backend live, student requests and admin PDF access menu await UI deployment. Old clients cannot open PDFs. Reviewer, auth and branding are committed at f4b1246 on feat/student-reviewer-and-auth.
- **Launch (local)** — A2 watch and asterisk intro with reduced motion, new PWA and adaptive icons, and native splash plugin. Web, Android and iOS exports passed. Chrome verified through offline reload. Physical phone launch pending.
- **Wristband:** Starts disconnected with no sample jobs or logs. Use Set up alerts to connect the simulated band or choose phone/earbuds. Demo is absent from the shared header.
- **Session picker:** Four cards in a 2×2 grid. Deep Work (default), Quiz/Exam, Overnight and Build. Start Session requires a custom name. Home quick starts retain presets.
- **Account access (local):** Launch → /welcome → verified CvSU login/signup or Skip for now. Guests go directly to Home with temporary local data. Restored users skip login. Completion is stored per user on this device. Forgot password uses the /login web callback. Chrome checks used mocked auth.

- **Admin** — Live admin dashboard RPC with searchable account status, email and last sign-in. New Astewrist signup marker pending deployment. Shared login routes authorized admins to /admin and confirmed CvSU students to the app. Accounts opens profile details and up to 50 synced records via live 0006. PDF access cards include the request source and five recent links. Live 0007 and signer record future links only. Chrome verified locally. UI awaits deployment. No physical device attached.
- **Loading (local):** Web tab skeletons cover first-load route downloads. Theme-aware skeletons during account, log, pairing, recovery and PDF link requests. Reduced motion supported.
- **Theme:** Navy dark by default from launch. Existing saved light preferences are respected. CLI pairing and Build command panels now follow the theme. Web controls use bundled controls.css for instant colors, including Home cards and header. A manual choice wins over cloud refreshes for the current session.

- **Phone installation (local)** — Home reminder and Settings → Help & Guides → Add to Home Screen. Android install prompt or manual steps, Safari instructions, seven-day dismissal.
- **App guide (local)** — Settings → Help & Guides → How to use Astewrist opens six topics with animated expansion, press feedback and reduced-motion support. Also available from Study tools and the last onboarding slide.
- **Custom exams (local)** — Reviewer → Build an exam. Ten formats, editable chart and graph problems, saved exams, one resumable attempt, timed practice, answer review and retry. English controls. Guest data is temporary.
- **Study tools (local)** — Home and Reviewer link to a study journal with one resume point, missed questions, bookmarks, spaced review, challenges, mock exams, analytics, planner, profile, offline shell, imports and tutor. Signed-in data stays on this device. Guests use memory only.
- **Focus (local)** — Solid blue active timer card, mini timer, 5–90 minute focus presets, configurable breaks, nine background sounds in balanced rows, compact Show more controls, overnight check-ins, summaries and Web Bluetooth band pairing.
- **Brand and commercial (local)** — “Focus on what matters.” is final in English and Filipino mode. Onboarding displays it as live text. The 102-second Remotion film includes 34 captures, a Web Bluetooth pairing and nap demo at 0:24–0:36, original music, synthetic English narration and captions. The wearable is simulated and needs Astewrist BLE support. See `commercial/README.md` for 4K120 and 1080p24 exports in ignored `commercial/out/`.

## Active Next Step
Prepared `docs/ux-improvement-prompt.md` for a future implementation pass with regression scenarios and performance measurements. Cross-device sync is scoped as a follow-up proposal in this prompt. No changes to app behavior.
Student UX review of `feat/ux-layout-redesign` at `b2c3b0a` in `docs/ux-review.html` and `output/pdf/Astewrist-UX-Review.pdf` (local Chrome guest walkthrough). Priorities include labeling attempted vs correct answers, showing actual exam alert output, separating naps from check-ins, searching study terms and simplifying quick starts. Recommendations only. Validate with students and on phones.
Local English and Filipino terms and privacy pages and Settings credit Gianeuz as developer and show © 2026 Asterwrist. No automatic cloud retention schedule is configured.

Friend test prepared on feat/mobile-ui-audio-and-pdf-protection at 9b580ab. See docs/feedback-form.md and scripts/create-feedback-form.gs. Google account access unavailable here. Run the script once, preview the draft and publish for the tester. User handles commit and push.
Validate paired CLI events and physical GATT tap, battery, haptic and stop behavior on Android. Web and Android exports pass. Native BLE still pending.

## Open Notes / Watchouts
- **Naming** — Astewrist locally. Production domain, Expo identifiers, storage keys and Supabase contracts retain legacy names.
- **README** — Updated for the local Astewrist feature set, guest walkthrough, CLI and hardware limits. Live link still serves Pabantay.
- **Google login (discussion only)** — Existing verified CvSU checks and /login redirect can be reused. No OAuth or shared Auth changes made.
- **Signup review (Dec 17):** Supabase email signup enabled, confirmation required. Login route and guest prompt verified in production bundle. The /login redirect is allowed. Eight restrictive policies and both user-facing Edge Function checks are live. Landing and new auth forms await web deployment. Verify inbox delivery and signed-in writes. Local sign-out now resets account state.
- **Android browser vibration:** Direct 600ms test, request status and visible-tab retry for repeating alerts. Mock verified only. Physical Android test pending.
- **Gear (local)** — Retired from the app, simulator and sync. Historical records, SQL migrations and existing commercial retained. Find My Wristband keeps GATT code 0x06.
- **Vercel Deployment Protection:** Default team `ssoProtection` (`all_except_custom_domains`) is enabled on `pabantay.vercel.app`; user can toggle it off in Vercel Dashboard for public capstone demos.
- **Host Browser Automation:** Chrome remote debugging (`127.0.0.1:9222`) is not enabled on the user's host, so automated live browser screenshots were skipped (builds verified via `npm run build:web`, `npm test`, `npm run typecheck`, and live Vercel `READY` deploy).
- **Installed Workspace Skill:** `.agents/skills/mobile-native/SKILL.md` (from `emilkowalski/skills`) for mobile web native feel & QA.
- **Video tools (local)** — Codex user skills remotion-best-practices, motion-clone, ffmpeg and openai-whisper installed. Whisper CPU CLI in ~/.local/bin uses an isolated environment. The tiny.en model is cached.
- **Sibling / Cross-Tool Handoff:** Full Antigravity-to-ChatGPT memory snapshot saved in `docs/memory/CHATGPT_HANDOFF.md`. Sibling Antigravity conversation `"Pabantay Phase 3: CLI Wrapper & Deploy"` also exists in the workspace.

## Quick Commands
- `npm test` — Run all Vitest suites (`79/79` passing).
- `npm run typecheck` — TypeScript check across all workspaces.
- `npm run dev:web` / `npm run dev:mobile` — Local Expo dev server for browser or Expo Go. Run from repo root after `npm install`.
- `npm run build:web` — Production Expo web export (`apps/mobile/dist`).
