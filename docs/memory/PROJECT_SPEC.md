# Astewrist — Product Specification & UX Guidelines

> Read this file when building features, copy, UI components, or demo scenarios.

## Terms and privacy
- The Privacy Policy explains PDF watermarking and PDF delivery history. Lecture lists omit that notice.
- Settings and both legal pages credit Gianeuz as the developer and display the bilingual © 2026 Asterwrist notice.
- Public English and Filipino pages are available before signup and in Settings under Help & Guides. Signup explains agreement to the terms and acknowledgment of the privacy policy. Maintain both translations in `apps/mobile/src/components/legal/legalCopy.ts`.

## Brand Identity
- Web switches use a 120 ms press response, 260 ms slide and 180 ms color transition. Reduced motion switches instantly.
- **Launch** — The two-second intro starts with the watch in the center and the star turns into place. The mark shrinks and slides into the upper-left logo as the page appears. Welcome and Home share the same header position. Subsequent navigation skips the intro.
- **Name:** **Astewrist** — a digital seatmate for CS students.
- **Brand copy:** The final tagline is “Focus on what matters.” in both languages. Use it in the README, onboarding, brand artwork and commercial.
- **Target Context:** CS student capstone/thesis interactive prototype expandable to physical ESP32/nRF52 BLE hardware.
- **Final logo** — A2 Braces. The watch fills 70% of the tile height. Both themes keep the `#102653` navy dial and white asterisk. The band and bezel use `#4195FF` on a `#102653` tile in dark mode and `#356DC2` on `#DFE8F7` in light mode.
- **Brand assets** — The masters are `logos/astewrist_app_icon.svg` and `logos/astewrist_app_icon_light.svg`. BrandMark renders the shapes inline with the current theme. Onboarding uses live text. Platform icons keep the navy design with padding for their respective masks.

## 3 Core Pillars
1. **Smart Session & Job Alerts**
   - Escalating wrist vibrations (**gentle pulse → stronger pulse → continuous buzz**) with **wristband tap-to-confirm** (`"I'm awake"`, `"Break taken"`, `"Checking error"`).
   - Start Session requires a user-entered name (with 3 mode-contextual 1-tap quick-fill suggestion chips) and orders Session Name → Mode (2×2 grid) → Target Duration → Overnight style (when Overnight) → collapsed Focus & Alert Options. Start stays above the tab bar, with an isolated active-session top summary card whenever a session is already running and a `SessionReplaceModal` (`Return/Resume`, `End and start`, `Cancel`) preventing silent overwrites. Home quick starts open Session with the selected mode, and `lab_exam` is labeled `Exam timer` (`Timer ng exam` in FIL) on Home to distinguish it from Reviewer practice quizzes.
   - Active Session shows a calm `Armed` state until an alert fires, displays plain-language `Next alert` (`getNextScheduledAlert`, midnight-safe across pause/resume), uses effective alert output copy (`useEffectiveAlertOutput`), and routes `Open Reviewer` to `/(tabs)/study`; simulator triggers live in a collapsed `Simulator controls` disclosure when Demo Mode is enabled.
   - **4 selectable session modes in a 2×2 grid**
     - `Deep Work` (default) — 50-minute focus sessions (or 1-tap Home Quick Focus using Welcome preview duration / 25 min default) with eye breaks and hydration nudges.
     - `Quiz/Exam` — Strictly silent timed checkpoints & submission countdowns (`willPlayAudio = false` even when `Earbuds Chime` is selected; uses connected wristband, silent phone vibration with `Test vibration` + tab-visibility notice, or honest visual-only fallback).
     - `Overnight` — Independent `Power nap` (shows live midnight-safe wake time, zero check-ins or pre-end warnings before wake, escalates Stage 1→2→3 after wake until confirmed) and `Stay awake` (keeps configurable check-ins) presets.
     - `Build` — CLI/webhook hook (`astewrist run python train.py`) alerting on finishing, completion, or crash/OOM.
2. **Reviewer**
   - Lessons, flashcards, exams, games and personal study tools are available from the center tab.
3. **Safety Net (Device + Run Reliability)**
   - Monitors wristband disconnects, low band/laptop battery (`<20%`), and lost CLI/SSH job heartbeats (`>45s`).
   - Chronological, date-grouped (`Today`, `Yesterday`, `Earlier`) and filterable **Activity Log** (`All`, `Sessions`, `Jobs`, `Alerts`, `Devices`). The header bell opens an actionable Notifications inbox (active alerts, upcoming deadlines, due cards, alert-level events, plus a link to the full Activity Log) and shows a subtle indicator dot when items need attention.

## 6 Distinct Haptic Patterns ("Know every buzz")
| Pattern ID | Purpose | Feel |
| :--- | :--- | :--- |
| `WELLNESS_NUDGE` | Focus / eye / hydration nudge | Gentle double tap |
| `TIMER_JOB_WAKEUP` | Timer / job finishing / wake-up | Slow pulses building faster & stronger |
| `JOB_CRASH_ERROR` | Build / training crash or OOM | Sharp triple pulse |
| `FIND_WRISTBAND` | Find My Wristband | Rapid locator pulses |
| `LOW_BATTERY` | Band or laptop low battery | Two short buzzes |
| `CONNECTION_LOST` | Band disconnect or laptop heartbeat lost | One long buzz |

## Multi-Channel Alert Output (No-Wristband & Earbuds Support)
- **First launch:** No connected band, job or activity history. Offer simulated pairing or phone/earbud setup. Show band telemetry only while linked.
- **4 Output Modes:** `BLE Wristband` (default + optional fallback), `Phone Vibration` (requests all 6 rhythms on supported devices, with a single-pulse fallback for rejected web patterns), `Earbuds Chime` (synthesized rhythmic audio cues mimicking each vibration waveform & escalation stage, ducking background music in Bluetooth earbuds), and `Phone + Earbuds` (both synchronized).
- **3 Earbud Tone Styles** — Soft Chime is the default bell sound. Clear Ping is a bright digital tone and Deep Pulse is a warm low note. Preview Sound plays two notes at the selected volume (45%, 70% or 100%).
- **Single-Source Effective Alert Output:** `resolveEffectiveAlertOutput` (`@astewrist/core`) and `useEffectiveAlertOutput` (`apps/mobile/src/services/alertOutput.ts`) drive setup summaries, active session copy, alert overlays, and playback routing. `Quiz/Exam` never promises or plays audio; web vibration never claims hardware buzzed from `navigator.vibrate()` alone and surfaces visible-tab / unavailable-vibration notices honestly.
- **No-Wristband Safety Net:** Choosing Phone Vibration / Earbuds Chime suppresses wristband-disconnect lapses while keeping laptop battery and SSH/CLI heartbeat watchdogs active.

## UX & Design System (Figma Mobile Prototyping Kit + Midnight Navy Dark Mode)
- **Authentication:** After launch, offer verified CvSU accounts or Skip for now. Guests go to Home and can sign in from Settings. Guest activity is temporary. Returning sessions bypass the landing page. Forgot password sends a reset link to a CvSU address and opens the web password form.
- **Palette (`apps/mobile/src/theme/tokens.ts`):**
  - **Light Mode:** Crisp `#FFFFFF` canvas, flat `#F8F9FE` neutral cards, `#EAF2FF` active/selected tints, `#E8E9F1`/`#D4D6DD` hairline dividers, Royal Blue `#006FFD` primary accent.
  - **Navy Dark Mode (default):** Deep Midnight Navy `#0A1224` canvas, `#111C36` surfaces, `#172647` muted fills, `#1F3259` hairline borders, Luminous Sky Blue `#3B8BFF` primary accent.
  - **Haptic / Alert Accent:** Astewrist Amber `#FE9E38` (light) / `#FFA94D` (dark) reserved strictly for haptic pulses, alert escalation highlights, Find/Wake CTAs, and Demo Mode pill.
- **Theme Switching:** Navy Dark Mode default + quick Light/Navy Dark toggle button in `AppHeader` and `Settings`.
- **Languages:** EN / FIL runtime toggle (`packages/core/src/i18n/translations.ts`).
- **Typography & Spacing:** `Inter` (400/500/600/700/800) + `JetBrains Mono` (code/GATT/CLI), Figma type scale (`H1 24`, `H2 18`, `H3 16`, `H4 14`, `Body M 14`, `Body S 12`), 8px spacing rhythm, 12px button/input radius, 16px flat card radius, ≥44px touch targets.
- **Accessibility:** Status pills pair **tinted badge + label (+ optional icon)** with zero circular dots; 16px input font size prevents iOS Safari auto-zoom.
- **Navigation:** 4-screen Onboarding (full-bleed hero + thin segmented progress bar + step bar) → 5-Tab Bar (`Home` | `Start Session` | `Reviewer` | `Activity Log` | `Settings`). Home shows ASTEWRIST in the header. Other tabs use their localized tab labels.
- **Pitch / Demo Mode:** Settings → Capstone & Developer Tools (collapsed disclosure) → Open Demo Mode is the sole entry point, alongside Accessibility & Design System. The **Demo Control Deck** (`DemoControlDeck.tsx`) triggers wristband taps, escalating alerts, disconnects, and simulated CLI job events without physical hardware.
- **Onboarding Step 2 (`pair-band.tsx`):** Leads with the 4 alert output channel cards (`Phone Vibration`, `Earbuds Chime`, `Phone + Earbuds`, `BLE Wristband`) at the top and reveals BLE band scan/connect controls only when `BLE Wristband` is selected.

## Study Reviewer
Mock exams draw without replacement from all seven subjects, one subject or one lesson. The timer allows one minute per question and continues while away. The custom exam builder accepts the selected subject and lesson.

Lesson games include Case Sort, Word Forge, Letter Rescue, Concept Hunt, Spot the Swap and Reason Builder. Lesson Quest interleaves four application examples with each lesson’s full deck. Students can select a lesson, continue from the first unfinished lesson, ask for hints and retry mistakes. Best scores persist on the device for signed-in students. Guest scores last for the session.

Boss Battle uses all cards in a lesson. Missed questions return until solved. Spend two energy to heal or remove a wrong choice. Rebuilding an answer restores three hearts at zero health. Battle accuracy counts all attacks. Each game awards up to three stars based on the best full round (50%, 75% and 100%).

The center Reviewer tab uses a 2-segment switcher: **Subjects** (default, with conditional study/exam `Resume`, indexed full-text search across subject codes/titles, lesson titles/filenames, flashcard terms/aliases, and question text—e.g. `"Big O"` finds `COSC 90 · Lesson 2 · Time complexity` with grouped match counts, a direct `Practice` CTA, and hidden quiz answers—and all seven subjects visible above the fold with honest `Not started` vs `mastered · attempted` progress) and **Practice & Tools** (clearly contrasting Custom Exam Builder vs. Quick Mock Exam alongside Lesson Games, Daily Challenge, Review Queue, and Study Workspace). Course views use a compact 3-button action row (`All lessons`, `Games`, `Exam`), in-subject concept search, and trustworthy lesson rows (`Not started` vs `9/9 attempted · 0 correct · Last quiz 0/9` + inline `Retry N` launching missed-only practice without inflating unique attempts). Post-quiz completion renders structured feedback (`summarizeQuizOutcome`): score, `>=2`-question `Strengths` (with a single-item caution note), `Needs review` topics, labeled estimated practice time (`~X min`), and a `Practice weak areas` button. Lesson Activities pair a 44 px header bookmark toggle with a 2×2 Core Study grid, grouped More Practice card, and elevated Lecture PDFs. Choose a single lesson or all lessons. The 56 groups have 459 ordered checkpoints with page ranges, optional written responses, typed recall with hints and pair matching. Flashcards and quizzes also include the original 56 questions. Retry missed items or matching sets. Guests can study and search concepts/lecture titles. Reading PDFs requires a verified CvSU account and one admin approval per student for the entire library. Admins can deny, revoke or reconsider a request. The request identifies the selected file. Students see a notice about filename and link issuance logging. Approval still covers all PDFs. Other study activities remain available.

Students can bookmark lessons and questions, resume one activity, practice missed and due cards, rate confidence, and try true/false, daily or timed practice. Study tools include account-local progress, deadlines, XP, recommendations and custom question sets from TXT, TSV or pasted text. The tutor uses cards and an available on-device browser model, falling back to matched notes. Private PDFs remain online only. Enabled builds automatically sync existing and new bookmarks, review marks, unfinished practice and an in-progress custom exam for verified students. Settings shows study sync status and Sync now. Compare lets students keep or load conflicting progress. Imported content, saved exam templates, history, results, goals, tasks, planner entries and photos stay local. See [study synchronization](../cross-device-sync-proposal.md).

Graded Reviewer questions keep Next or Finish at the bottom. Incorrect answers show a correction and the retry interval applied on advancement. Ratings remain available where they change scheduling. When focus ends, the mini timer crossfades in place over 150 ms with a 220 ms checkmark. Done acknowledges the matching alert. Summary opens the recorded run and Back restores the question. Reduced motion shows the final state immediately.

The active session timer and job summary share a solid blue (#2857DB) background in both themes. Deep Work supports optional focus blocks with separate break time. Overnight supports check-ins. The active timer is available inside Reviewer. Focus presets range from 5 to 90 minutes. Focus and sound choices start with one row each. Expanded sounds use rows of four, three and three, keeping noise options together. Independent Show more controls animate extra rows and rotate the arrows like Daily Insight. Each selection stays visible when collapsed. Choosing a longer block raises the target to the next fitting preset. Shortening the target caps the block. Synthetic audio loops include Rain, Ocean, Forest, Stream, Campfire, Café and brown, pink and white noise. Quiz/Exam stays silent.

### Custom exams
The Build and Resume exam card uses a solid blue (#2857DB) background.
Students can start from blank, a preset or a filtered selection of lessons, prompts and imported notes. Ten formats include self-graded written responses and numerical problems. Editable bar charts cover mean, median, range and sum. Weighted graphs cover shortest path and minimum spanning tree. Each question counts for one point. Timers continue away from the screen. Users can save, copy and modify exams and retry missed items.

### Phone installation
Mobile browsers offer a Home card outside active sessions and safety lapses. Dismiss for seven days or use Settings → Help & Guides → Add to Home Screen at any time before installation. The browser controls installation. Manual instructions cover Android Chrome and iPhone Safari.

### Daily Insight & Home Dashboard
Home prioritizes immediate student actions without duplicating cards: `Dashboard` (greeting + inline Alert Output status pill + Today’s focus goal ring with inline animated goal picker & stats link + labeled `Daily Insight & Tasks` row showing real missed-review timing like `9 missed · review in 10 min` and an inline `Review mistakes / Retry N` shortcut instead of `"All caught up"`), conditional protection warning, Active Session Hero (solid `#2857DB` blue card with translucent progress track) or one-tap `Quick focus` Deep Work card (carrying Welcome preview duration or 25 min default, editable 16 px name, `Customize` carrying the current name and duration once, `<600ms` rapid-tap guard, and `SessionReplaceModal`), unified study/exam `Resume`, `Recommended next` card (driven by `recommendNextActivity` with compact `5m | 10m | 15m | 30m | 60m` time picker, plain-language reason, labeled `Estimated ~X min` duration, and honest zero-fake-data starter for new users), and a horizontal Quick Session Modes carousel (labeling `lab_exam` as `Exam timer`). Tapping `Daily Insight & Tasks` opens `/learning?page=brief`. The fixed header places the notification bell (with an actionable dot indicator) beside the theme toggle. Unfinished tasks carry forward. Signed-in tasks stay in the local journal and guest tasks are temporary.

### Laptop pairing
Settings → Alerts & Devices → Connect Laptop CLI navigates to `/laptop-cli`, hosting `LaptopPairing` (direct Node command + bilingual Windows/macOS/Linux guide), paired host revocation, revocable-host privacy note, and signed-in test crash trigger.

### Navigation tutorial
First-time guests and students who finish setup get a five-tap tour on Home. Each step highlights the next tab and accepts only that action or Skip tutorial. The order is Session → Reviewer → Activity → Settings → Home. Skipping the intro slides also skips the tour. Guests choosing Skip for now on Welcome still get the tour. Completion and Skip are remembered per account or guest on this device. An interrupted first tour starts over on the next eligible launch. Alerts take priority.

### App guide
Settings groups Replay Navigation Tutorial, How to use Astewrist and Replay Onboarding Walkthrough under Help & Guides above Demo Mode. Study tools and the last onboarding slide also open the guide. Expand topics independently for numbered instructions. Topic headers respond to presses, chevrons rotate and steps ease open and closed unless reduced motion is enabled. Feature shortcuts are available after setup.
