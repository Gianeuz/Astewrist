# A Software Requirements Specification (SRS)

**Astewrist: A Web- and Mobile-Based Focus, Multi-Channel Haptic Alert, Build Monitoring, and Academic Review Companion System for BSCS Students of Cavite State University**

> *"Focus on what matters."*

| Institutional Field | Value |
| :--- | :--- |
| **Institution** | Republic of the Philippines — Cavite State University (Don Severino delas Alas Campus, Indang, Cavite) |
| **College & Department** | College of Engineering and Information Technology (CEIT) — Department of Computer Studies (DCS) |
| **Course & Section** | COSC 70: Software Engineering I — BSCS 3 - 1 (1st Semester, A.Y. 2026–2027) |
| **Prepared by** | System Analysts — Team Astewrist (BSCS 3-1) |
| **Project Team** | `[Project Manager — Surname, FirstName M.I.]` (PM); `[System Analyst — Surname, FirstName M.I.]` (SA); `[Developer 1 — Surname, FirstName M.I.]` (Frontend / Mobile & Study Tools); `[Developer 2 — Surname, FirstName M.I.]` (Backend / Supabase / CLI / BLE); `[Tester / Documenter — Surname, FirstName M.I.]` (QA / Doc) |
| **Instructor** | Prof. Coleen Creus |
| **Document ID / Date / Version** | `COSC70-SRS-05` · December 22, 2026 · Version 1.1 |

---

## Table of Contents

- **1. Introduction**
  - 1.1 Document Conventions
  - 1.2 Purpose
  - 1.3 Product Scope
    - 1.3.1 Specific Objectives
    - 1.3.2 Scope of Delimitation
- **2. Overall Description**
  - 2.1 Product Perspective
  - 2.2 Product Functions
  - 2.3 Design and Implementation Constraints
  - 2.4 Assumptions and Dependencies
  - 2.5 User Documentation
- **3. Data Requirements**
  - 3.1 Data Validation Rules
  - 3.2 Data Security and Privacy Requirements
  - 3.3 Data Retention and Backup Requirements
- **4. System Features and Requirements**
  - 4.1 Functional Requirements
  - 4.2 Non-Functional Requirements
- **5. System Models and Diagrams**
  - 5.1 Description of Procedures and Functions
  - 5.2 Use Case Diagram
    - 5.2.1 User Classes and Characteristics
  - 5.3 Entity Relationship Diagram (ERD)
  - 5.4 Activity Diagram
- **6. Appendices**
  - Appendix A: Intended Audience and Reading Suggestions
  - Appendix B: Glossary
  - Appendix C: References

### Revision History

| Version | Date | Description | Author(s) |
| :--- | :--- | :--- | :--- |
| 1.0 | November 16, 2026 | Initial Version — Baseline requirements, domain validation rules, and UML/ERD models | System Analysts (Team Astewrist) |
| 1.1 | December 22, 2026 | Final Version — Aligned with verified codebase (10 `pabantay_*` tables, 4 Edge Functions, 126 Vitest tests, UX smoothness pass) | System Analysts (Team Astewrist) |

---

## 1. Introduction

### 1.1 Document Conventions

This Software Requirements Specification (SRS) adheres to IEEE Std 830-1998, ISO/IEC/IEEE 29148:2018, and the Cavite State University — College of Engineering and Information Technology (CEIT) COSC 70 academic specification format. The following formatting, linguistic, and traceability conventions apply throughout this document:

- **Typographic Conventions:** Formal narrative prose uses serif typography (Times New Roman / Liberation Serif, 11 pt). Monospace formatting (`JetBrains Mono` / `Courier New`) denotes SQL tables, columns, regular expressions, Zod schemas, BLE GATT UUIDs, CLI commands, HTTP/RPC endpoints, and file paths. **Bold** highlights UI screen labels, controls, and domain terms at first definition; *italics* denote emphasis, figure captions, and localized strings.
- **Requirement Identifiers:** Functional requirements follow the structured scheme `FR-<DOMAIN>-<NN>` (`01`–`34`), where `<DOMAIN>` denotes the functional area (`AUTH` Authentication & Guest Mode, `SESS` Focus Sessions, `ALRT` Multi-Channel Alerts & BLE, `REV` Academic Reviewer & Games, `EXAM` Custom Exam Builder & Workspace, `CLI` Laptop CLI & Safety Net, `ADM` Admin Dashboard & PDF Governance). Non-functional requirements follow `NFR-<CATEGORY>-<NN>` (`01`–`18`), spanning `PERF` (Performance), `USAB` (Usability & Accessibility), `REL` (Reliability & Availability), `SEC` (Security & Privacy), and `PORT` (Portability & Maintainability).
- **Normative Modal Verbs (IETF RFC 2119):**
  - **shall** — Indicates a mandatory, contractually verifiable requirement that must be implemented and demonstrated.
  - **should** — Indicates a strong engineering recommendation or quality target that ought to be satisfied unless an explicit documented trade-off applies.
  - **may** — Indicates an optional capability or future extension point (such as Phase 4 hardware integration).
- **MoSCoW Priority Tags:** Every requirement carries a priority classification: **Must** (essential for SE I acceptance), **Should** (high-value operational or pedagogical capability), or **Could** (desirable enhancement or forward-compatible hook).
- **Verification Methods:** Requirements map to concrete verification mechanisms: `Unit Test (Vitest)`, `Integration Test`, `Inspection (SQL/Code)`, `Demonstration (Web/Mobile)`, and `Browser Telemetry (Headless Chromium)`.

### 1.2 Purpose

The purpose of this Software Requirements Specification (Version 1.1) is to define a complete, unambiguous, and verifiable baseline of the functional, non-functional, data, security, privacy, and external interface requirements for **Astewrist** — a web- and mobile-based focus, multi-channel haptic alert, build monitoring, and academic review companion system engineered for Bachelor of Science in Computer Science (BSCS) students and Department of Computer Studies (DCS) administrators at Cavite State University (CvSU).

This SRS serves three concrete operational audiences: (1) academic evaluators (Prof. Coleen Creus and COSC 70 panelists) assessing scope completeness, engineering rigor, and traceability; (2) Team Astewrist developers and testers maintaining the Expo monorepo, PostgreSQL 17 schema (`10` isolated `pabantay_*` tables), `4` Supabase Edge Functions, Node 22 CLI, and `126` automated Vitest tests; and (3) future capstone engineering iterations expanding the software-first SE I release to physical ESP32/nRF52 BLE wristbands in Phase 4.

### 1.3 Product Scope

**Astewrist** (*"Focus on what matters."*) is an integrated digital seatmate designed specifically for Computer Science students who routinely juggle silent laboratory examinations, long programming builds or machine learning training runs, overnight coding sprints, and dense seven-subject semester coursework. Rather than forcing students to context-switch across disconnected timer apps, disruptive phone alarms, scattered lecture PDF folders, and fragile terminal sessions, Astewrist consolidates four core workflows into a single cross-platform Progressive Web App (PWA) and mobile client backed by Supabase Cloud and a lightweight laptop CLI agent:

1. **Smart Focus Sessions & Multi-Channel Alerting:** Four domain-tuned session modes (`Deep Work`, `Quiz/Exam`, `Overnight` with independent `Power nap` vs `Stay awake`, and `Build`) paired with six distinct haptic waveforms, three-stage escalation, and four hardware-free or hardware-ready output channels (`BLE Wristband`, `Phone Vibration`, `Earbuds Chime`, and `Phone + Earbuds`).
2. **Academic Reviewer, Gamified Recall & Custom Exam Builder:** A unified seven-subject BSCS 3-2 library (`56` lesson groups, `459` guided checkpoints, `515` flashcard/quiz prompts), instant full-text concept search, honest coverage-versus-mastery progress telemetry, six lesson games plus Lesson Quest and Boss Battle (`224` sorting examples), and a 10-format Custom Exam Builder supporting editable statistical bar charts and weighted graph problems.
3. **Privacy-First Laptop CLI Build Watch & Safety Net:** A zero-dependency Node.js 22 wrapper (`astewrist.mjs`) that pairs via short-lived 6-digit codes, reports executable basename, 15-second heartbeats, and exit status over HTTPS without transmitting command arguments or terminal output, and triggers Safety Net alarms on crashes, low battery (`<20%`), band disconnects (`>=20s`), or lost heartbeats (`>45s`).
4. **Institutional CvSU Access & Admin Private PDF Governance:** Verified `@cvsu.edu.ph` student onboarding alongside frictionless ephemeral Guest Mode, complemented by a role-isolated DCS Administrator Dashboard (`/admin`) governing student access to `61` private lecture PDFs (`941` pages, `62` Storage objects) through server-side access verification, per-page attribution watermarking, and audit logging.

#### 1.3.1 Specific Objectives

1. **Deliver Hardware-Agnostic Focus & Escalating Alerting:** Provide four structured CS study/work session modes, six distinguishable haptic/audio rhythm patterns, and deterministic three-stage escalation with strict zero-audio enforcement during `Quiz/Exam` sessions so students benefit immediately via phone vibration or earbuds without purchasing wearable hardware.
2. **Eliminate Scattered Study Materials & Misleading Mastery Signals:** Centralize all seven BSCS 3-2 subjects into a searchable, offline-capable reviewer with honest attempt-versus-accuracy separation, structured post-quiz diagnostics, six interactive recall games, and a 10-format custom exam builder.
3. **Monitor Long-Running Laptop Builds Privately:** Enable students to supervise builds, test suites, and ML training jobs from their phone or web browser using a zero-dependency Node 22 CLI wrapper and a 45-second cloud/client heartbeat watchdog that never exfiltrates command arguments or console stdout.
4. **Enforce Institutional Access Control & Private PDF Governance:** Restrict cloud persistence and private lecture PDF access strictly to verified `@cvsu.edu.ph` students via PostgreSQL Row-Level Security (RLS), single-approval DCS administrator workflows, non-cacheable server-mediated PDF delivery, and RA 10173-compliant privacy disclosures.
5. **Guarantee Verified Mobile-Native Performance & Reliability:** Achieve zero non-timer DOM mutations during active countdowns, sub-100 ms local search, bilingual English/Filipino accessibility with Light/Midnight Navy Dark themes, and automated verification across core state machines, BLE transport simulation, and UI motion contracts.
6. **Maintain Clean Phase 4 Hardware Expandability:** Abstract all wearable commands behind a unified `HardwareTransport` interface and standardized 4-byte BLE GATT payload encoder so physical ESP32/nRF52 wristbands can replace the simulator in Phase 4 without altering UI or session logic.

#### 1.3.2 Scope of Delimitation

To maintain clear academic and engineering boundaries for COSC 70 (Software Engineering I), the following capabilities are explicitly excluded from Version 1.1:

1. **Software-First Delivery (Physical BLE Hardware Deferred to Phase 4):** While Astewrist implements the full `HardwareTransport` abstraction, `SimulatedBleTransport`, optional browser Web Bluetooth pairing (`browserBand.ts`), and 4-byte GATT payload encoding, native mobile BLE scanning via `react-native-ble-plx` (`packages/ble/src/real-ble-transport.ts`) and custom ESP32/nRF52 wristband firmware/fabrication are deferred to Phase 4. Additionally, legacy BLE Gear proximity guard functionality has been retired from active UI, simulator, and sync flows (historical schema columns remain untouched for migration compatibility, and `FIND_WRISTBAND` retains GATT code `0x06`).
2. **No Cross-Device Study Progress Cloud Sync in SE I:** Signed-in study marks, lesson/question bookmarks, Daily Insight tasks, game best scores, custom exams, and resumable study/exam snapshots are stored locally per account in `AsyncStorage` (`pabantay:study:v1:<uid>`). Cross-device cloud synchronization (`pabantay_study_marks`, `pabantay_study_bookmarks`, `pabantay_study_resume`) is formally scoped as a separate follow-up initiative in `docs/cross-device-sync-proposal.md` and is not deployed in Version 1.1.
3. **Online-Only Authenticated Private Lecture PDFs:** Although bundled flashcards, checkpoints, and the web app shell operate offline via the generated PWA service worker, the 61 private lecture PDFs reside exclusively in private Supabase Storage (`pabantay_reviewer`), require live verified authentication plus admin approval, and are strictly excluded from offline PWA caching.
4. **Institutional Email Restriction for Cloud Accounts:** Student signup, email verification, password recovery, and cloud database access are restricted exclusively to `@cvsu.edu.ph` email addresses. Non-CvSU visitors may use Guest Mode locally without cloud persistence; administrative logins require a server-provisioned `pabantay_admin` identity.
5. **No Telephony/SMS Alerting, Life-Safety Guarantees, or Automated Cloud Purge Cron:** Astewrist does not integrate paid SMS/cellular gateways, is not certified for medical or emergency life-safety alarms (users are advised in Terms & Conditions to retain a backup alarm for critical deadlines), and does not run an automated scheduled cloud data-purge cron job in SE I.

---

## 2. Overall Description

### 2.1 Product Perspective

Astewrist is a self-contained, multi-package TypeScript monorepo (`npm workspaces`) combining cross-platform frontend delivery with managed cloud serverless infrastructure and a local developer workstation CLI:

- **Client Application (`apps/mobile` — `@astewrist/mobile`):** Built with Expo SDK `~58.1.3`, Expo Router `~58.1.0`, React `19.3.0`, React Native `0.88.2`, and Zustand `^5.1.0`. Deployed as a production static PWA on Vercel (`https://pabantay.vercel.app`) with SPA routing fallback and also exportable to Android and iOS bundles.
- **Shared Pure Domain Engine (`packages/core` — `@astewrist/core`):** Houses runtime-independent Zod schemas (`domain.ts`), six haptic pattern specifications and synchronized earbud audio schedules (`patterns.ts`), complete EN/FIL localization dictionaries (`translations.ts`), and four deterministic state machines (`session-machine.ts`, `escalation-engine.ts`, `effective-alert-output.ts`, `safety-net.ts`).
- **Hardware Abstraction Layer (`packages/ble` — `@astewrist/ble`):** Defines `HardwareTransport` and canonical `ASTEWRIST_BLE_GATT` UUID constants, implemented by `SimulatedBleTransport` (powering Demo Mode and tests), complemented by browser Web Bluetooth (`apps/mobile/src/services/browserBand.ts`), and stubbed for Phase 4 native BLE (`real-ble-transport.ts`).
- **Laptop CLI Agent (`packages/cli` — `@astewrist/cli`):** A zero-dependency Node.js 22+ script (`astewrist.mjs`, with backward-compatible `pabantay` alias) running directly on Windows, macOS, and Linux terminals to pair workstations and stream build/job lifecycle heartbeats to Supabase Edge Functions.
- **Cloud Backend (Supabase Project `ginpooevqszyhvwvnqct`):** Provides managed PostgreSQL 17 with RLS, Supabase Auth (verified `@cvsu.edu.ph` email confirmation + server-assigned `pabantay_admin` metadata), Private Storage bucket `pabantay_reviewer`, Realtime WebSocket (`supabase_realtime` publication + user-scoped Broadcast channel `pabantay:user:<uid>`), and four Deno Edge Functions.

> **Technical Namespace Isolation Note (`pabantay_*` Prefix):** Astewrist shares Supabase project `ginpooevqszyhvwvnqct` with the developer's earlier *Pagising* project under Supabase free-tier project limits. To guarantee strict schema and operational isolation—ensuring zero modification to legacy Pagising tables (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`)—every Astewrist database table, SQL function, Storage bucket (`pabantay_reviewer`), Edge Function (`pabantay-*`), Realtime topic (`pabantay:user:<uid>`), local CLI configuration (`~/.pabantay/config.json`), and current Vercel hostname (`pabantay.vercel.app`) intentionally preserves the `pabantay` namespace prefix while presenting the official **Astewrist** brand throughout the user interface.

### 2.2 Product Functions

#### Table 1. Summary of Astewrist Major Functional Pillars

| Functional Pillar | Core Capabilities Delivered in Version 1.1 |
| :--- | :--- |
| **1. Authentication, CvSU Access & Guest Mode** | Launch intro animation (`2.0s` A2 Braces watch + asterisk), `/welcome` entry, verified `@cvsu.edu.ph` signup/login/resend, `/login` password recovery with memory-only session, frictionless "Skip for now" Guest Mode (volatile RAM only), per-user onboarding persistence, clean sign-out isolation. |
| **2. Focus Sessions & Multi-Channel Alerts** | 4 modes (`Deep Work`, `Quiz/Exam`, `Overnight` [`Power nap` / `Stay awake`], `Build`), 5–90 min focus blocks & breaks, 9 synthetic ambient loops, `<600ms` rapid-tap guard & `SessionReplaceModal`, 6 haptic patterns, 3-stage escalation, 4 output modes (`BLE Wristband`, `Phone Vibration`, `Earbuds Chime` [3 tones], `Phone + Earbuds`), strict silent `Quiz/Exam`, optional Web Bluetooth & Demo Control Deck. |
| **3. Academic Reviewer, Search & Lesson Games** | 7 BSCS 3-2 subjects, 56 lessons, 459 guided checkpoints, 515 flashcard/quiz prompts, lazily indexed full-text concept search (hidden answers), separated attempted/correct/mistake metrics (`Retry N`), structured post-quiz diagnostics, 6 Lesson Games + Lesson Quest + Boss Battle (`224` sorting examples, 3-star best scores). |
| **4. Custom Exam Builder & Study Workspace** | 10 question formats (including self-graded written, numeric, editable bar charts, weighted graph shortest-path/MST), Quick Mock Exams (1 min/question wall-clock timer), spaced-review marks, bookmarks, Daily Insight & Tasks, `Recommended next` (5m–60m buckets), TXT/TSV/pasted imports, offline PWA shell & local Study Tutor. |
| **5. Laptop CLI Build Watch & Safety Net** | 6-digit single-use pairing code (10-min TTL), SHA-256 `pbt_...` tokens stored in POSIX `0600` `~/.pabantay/config.json`, `astewrist pair/run/status` (Node 22, `shell: false`, basename-only privacy, 15s heartbeats), 45s heartbeat-lost watchdog, `<20%` battery alert (4h cooldown), `>=20s` band disconnect check, chronological Activity Log & Notifications Inbox. |
| **6. Admin Dashboard & Private PDF Governance** | Isolated `/admin` portal (memory-only client, pinned admin UUID + `pabantay_admin` metadata + live password session, 10-min / blur auto-clear), searchable account directory, per-account 50-record inspection, single library-wide PDF approval/denial/revocation (`61` PDFs / `941` pages), server-mediated `Cache-Control: no-store` delivery with per-page email/UTC watermark & `pabantay_pdf_links` audit trail. |

### 2.3 Design and Implementation Constraints

1. **Mandatory Technology Stack:** Node.js `v22.22.1`, TypeScript `~6.0.3`, Vitest `^5.1.0`, Expo SDK `~58.1.3`, Expo Router `~58.1.0`, React `19.3.0`, React Native `0.88.2`, React Native Reanimated `4.7.1`, Zustand `^5.1.0`, `@supabase/supabase-js` `^2.120.0`, and PostgreSQL `17`. Workspace packages `@astewrist/core` and `@astewrist/ble` export TypeScript source directly (`"main": "./src/index.ts"`).
2. **Routing & Deployment Structure:** Expo Router routes shall reside strictly inside `apps/mobile/app/` (never `apps/mobile/src/app/`). Production web builds export via `npm run build:web` (`expo export --platform web && node scripts/offline.mjs`) to `apps/mobile/dist` and deploy on Vercel with SPA fallback rewrite `/(.*) -> /index.html` and default team `ssoProtection` intact.
3. **Shared Supabase Isolation:** All database migrations, RLS policies, RPCs, Edge Functions, and Storage buckets shall operate strictly within the `pabantay_*` namespace; zero DDL or DML statements may reference legacy Pagising tables.
4. **Repository Hygiene & Secret Protection:** Local `.env` files, build artifacts (`apps/mobile/dist/`, `.expo/`), commercial render outputs, and the 61 raw lecture PDFs (`~/Documents/CvSU-3.2-PDFs/`) shall remain excluded from Git tracking.
5. **Browser & Mobile API Constraints:**
   - **Web Vibration API (`navigator.vibrate`):** Requires an active visible browser tab and prior user gesture on Android Chrome, and is unavailable on iOS Safari; Astewrist never claims hardware vibration succeeded purely from API invocation and transparently surfaces `Test vibration`, visible-tab, and fallback notices.
   - **Web Audio API:** AudioContext creation/resumption requires user interaction; synthesized earbud cues release oscillator/buffer nodes on `onended` to prevent memory leaks.
   - **Web Bluetooth API:** Restricted to secure HTTPS origins on Chromium-family browsers (`browserBand.ts`); unsupported browsers automatically hide or disable Web Bluetooth pairing while preserving software-first output channels.
   - **Silent Exam Guard:** `Quiz/Exam` (`lab_exam`) enforces `willPlayAudio = false` across setup, active timer, alert overlays, and audio dispatch regardless of user channel preference.
6. **Mobile-Native UX & Accessibility Constraints:** Minimum `44 × 44 px` touch targets; `16 px` minimum input font size to prevent iOS Safari auto-zoom; non-color-only status pills (tinted surface + text label + optional icon, zero ambiguous color dots); complete `prefers-reduced-motion` support; WCAG 2.1 AA contrast across Light and Midnight Navy Dark themes.
7. **Legal & Regulatory Constraints:** Full compliance with **Republic Act No. 10173 (Philippine Data Privacy Act of 2012)** and Cavite State University academic policies governing authorized personal study of instructor lecture materials.

### 2.4 Assumptions and Dependencies

- **Managed Cloud Availability:** Cloud authentication, session/job/alert synchronization, Realtime WebSocket broadcasts, and private lecture PDF delivery depend on the operational availability of Supabase Cloud (`ginpooevqszyhvwvnqct`) and Vercel Edge hosting (`pabantay.vercel.app`).
- **Institutional Email Infrastructure:** New student account registration and password recovery depend on reliable SMTP delivery to `@cvsu.edu.ph` inboxes and users clicking verification links redirected to `https://pabantay.vercel.app/login`.
- **Network Connectivity Profile:** HTTPS/WSS connectivity is assumed for cloud sync, Laptop CLI job alerting, admin governance, and private lecture PDF access. Offline operation is supported exclusively for the cached PWA shell, bundled reviewer decks, lesson games, custom exams, and local Study Tutor fallback.
- **Workstation & Device Environment:** Students using Laptop Build Watch are assumed to have Node.js 22+ installed on Windows, macOS, or Linux with outbound HTTPS access. Mobile/web users are assumed to run modern evergreen browsers (Chrome, Edge, Safari, Firefox) or Expo-compatible Android/iOS runtimes.
- **Hardware Optionality:** Day-one deployment assumes students do not own a physical ESP32/nRF52 wristband; physical BLE compatibility assumes a Phase 4 peripheral exposing the `ASTEWRIST_BLE_GATT` service and characteristic UUIDs.

### 2.5 User Documentation

The following documentation artifacts accompany Astewrist Version 1.1 across in-app, repository, and COSC 70 deliverables:

1. **Interactive In-App Guide (`/learning?page=tour`):** Six expandable instructional topics (accessible from Settings → Help & Guides → *How to use Astewrist*, Study Tools, and the final onboarding slide) featuring animated disclosures, reduced-motion compliance, and deep feature shortcuts.
2. **4-Screen Onboarding Walkthrough (`/(onboarding)/`):** Guided first-run setup covering product overview (`intro`), notifications/permissions (`permissions`), alert output channel selection and optional BLE pairing (`pair-band`), and interactive haptic/audio rhythm previews (`buzz-patterns`), replayable anytime from Settings.
3. **Bilingual Legal & Privacy Documentation (`legalCopy.ts`):** English and Filipino *Terms and Conditions* and *Privacy Policy* accessible prior to signup and under Settings → Help & Guides, detailing guest vs. local vs. cloud storage, CLI metadata minimization, PDF watermarking/logging, retention, and RA 10173 / NPC rights.
4. **Cross-Platform Laptop CLI Guide (`packages/cli/README.md` & `/laptop-cli`):** Bilingual step-by-step instructions for Windows (PowerShell/CMD), macOS (zsh), and Linux (bash) covering Node 22 verification, 6-digit pairing, `status`/`run` execution, shell-free syntax, and host revocation.
5. **Phone Installation Guide (`InstallPrompt.web.tsx`):** Guided Android Chrome PWA installation and manual iOS Safari *Add to Home Screen* instructions available on Home (outside active sessions, 7-day dismissal) and Settings → Help & Guides.
6. **Administrator Operational Reference & SE I Technical Documentation:** Admin workflow documentation covering `/admin` isolation, account timeline inspection, and PDF approval/revocation, supplemented by `README.md` and `COSC70-TD-03` (Technical Documentation).

---

## 3. Data Requirements

### 3.1 Data Validation Rules

Every persistent database column, RPC parameter, Edge Function request body, and client domain payload is validated using Zod schemas (`packages/core/src/schemas/domain.ts`), TypeScript helper guards (`supabase/functions/_shared/cvsu.ts`), and PostgreSQL 17 `CHECK`, `NOT NULL`, `UNIQUE`, and foreign-key constraints (`supabase/migrations/0001`–`0007`).

#### Table 2. Authoritative Data Validation Rules (Zod Schemas & PostgreSQL 17 Constraints)

| Entity / Domain | Field / Attribute | Type & Requirement | Exact Validation Rule / Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- | :--- |
| **Auth / Identity** | `email` (student) | `text`, Required | SQL RLS: `~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$'` · App/Edge: `/^[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*@cvsu\.edu\.ph$/i`, local-part `<= 64` chars, `email_confirmed_at IS NOT NULL` | `cvsu.ts`, RLS `0002`, RPC `0005` |
| **Profile (`pabantay_profiles`)** | `locale`, `theme` | `text`, Required | `locale IN ('en','fil')` (default `'en'`); `theme IN ('light','dark')` (default `'light'` DB / `'dark'` app launch) | Zod, SQL `0001` |
| **Profile (`pabantay_profiles`)** | `vibration_strength` | `integer`, Required | `25 <= vibration_strength <= 100` (default `75`; presets Soft=45, Balanced=75, Strong=100; priority `>=5` alarms floor at `65`) | `patterns.ts`, SQL `0001` |
| **Profile (`pabantay_profiles`)** | `display_name`, `student_course` | `text`, Required | Non-null defaults (`'CS Student'`, `'BS Computer Science'`); truncated to `100` chars in admin RPC projection | SQL `0001`, `0004`, `0006` |
| **Session (`SessionConfig` / `pabantay_sessions`)** | `mode`, `status` | `enum` / `text`, Required | `mode IN ('deep_work','lab_exam','hackathon_overnight','build_ml_watch')`; `status IN ('active','paused','alerting','completed','ended_early')` | Zod `domain.ts`, SQL `0001` |
| **Session (`SessionConfig`)** | `title`, `durationMinutes` | `string`, `int`, Required | `title.length >= 1` (required user input on Start Session); `1 <= durationMinutes <= 720` | Zod `domain.ts`, Store |
| **Session (`SessionConfig`)** | `focusBlockMin`, `breakMin`, `checkInMin` | `int`, Optional | `focusBlockMin: 5..90`; `breakMin: 1..20`; `checkInMin: 5..60` (choosing longer block raises target; shortening target caps block) | Zod `domain.ts`, UI |
| **Session (`SessionConfig`)** | `overnightPreset`, `sound` | `enum`, Optional | `overnightPreset IN ('power_nap','stay_awake')`; `sound IN ('Rain','Ocean','Forest','Stream','Campfire','Café','Brown noise','Pink noise','White noise')` | Zod `domain.ts` |
| **Session (`SessionConfig`)** | Wellness & Lead Intervals | `number`, Defaulted | `eyeBreakIntervalMin: 5..60` (def `20`); `hydrationIntervalMin: 15..120` (def `45`); `leadStage1Min: 1..30` (def `10`); `leadStage2Min: 1..15` (def `5`); `leadStage3Min: 0.5..5` (def `1`) | Zod `domain.ts` |
| **Alert Output** | `AlertOutputMode`, `AlertToneStyle` | `enum`, Required | `AlertOutputMode IN ('wristband','phone_vibrate','earbuds_tone','phone_and_earbuds')`; `AlertToneStyle IN ('soft_toot','crisp_beep','low_hum')` | Zod `domain.ts`, `alertOutput.ts` |
| **Alert (`pabantay_alerts`)** | `pattern_id` | `enum` / `text`, Required | Runtime Zod: `('WELLNESS_NUDGE','TIMER_JOB_WAKEUP','JOB_CRASH_ERROR','FIND_WRISTBAND','LOW_BATTERY','CONNECTION_LOST')` *(Note: SQL `0001` retains legacy `'GEAR_GUARD_ALARM'` in place of `'FIND_WRISTBAND'`, which maps to GATT `0x06` locally)* | Zod `domain.ts`, SQL `0001` |
| **Alert (`pabantay_alerts`)** | `escalation_stage`, `priority`, `status`, `ack_source` | `int` / `text`, Required | `escalation_stage IN (1,2,3)`; `priority: 1..6`; `status IN ('active','acknowledged','resolved','escalated_phone')`; `ack_source IS NULL OR IN ('wristband_tap','phone_ui','auto')` | Zod `domain.ts`, SQL `0001` |
| **Job (`pabantay_jobs` / CLI)** | `jobId`, `command`, `event`, `status` | `text`, Required | `jobId.length >= 1`, `command.length >= 1` (basename only); `event IN ('job.started','job.heartbeat','job.progress','job.finishing','job.completed','job.crashed','job.cancelled')`; `status IN ('running','finishing','completed','crashed','heartbeat_lost','cancelled')`; `UNIQUE(user_id, external_job_id)` | Zod, `pabantay-job-events`, SQL `0001` |
| **Job (`pabantay_jobs` / CLI)** | `progress_pct`, `eta_seconds`, `laptop_battery_pct`, text caps | `int` / `text`, Optional | `progress_pct: 0..100`; `eta_seconds: NULL or >= 0`; `laptop_battery_pct: NULL or 0..100`; Edge caps: `label <= 120`, `hostName <= 80`, `errorSummary <= 500` chars | Zod, `pabantay-job-events`, SQL `0001` |
| **Device (`pabantay_devices`)** | `kind`, `preset`, `guard_mode`, `proximity_state`, bounds | `text` / `int`, Required | `kind IN ('band','tag')`; `preset IN ('band','laptop','charger','usb_ssd','bag','id_keys','custom')`; `guard_mode IN ('leave_behind','nap_away')`; `proximity_state IN ('near','drifting','too_far','disconnected')`; `battery_pct: 0..100`; `sensitivity_offset_dbm: -10..10`; `grace_period_sec: 0..60`; `UNIQUE(user_id, mac_or_sim_id)` | Zod, SQL `0001` |
| **CLI Pairing & Tokens** | `code`, `token_hash`, `label` | `text`, Required | `char_length(code) = 6` & `/^\d{6}$/`, 10-min TTL (`expires_at`), single-use atomic `consumed_at`; `token` format `pbt_<48 hex>`, stored as unique SHA-256 `token_hash` + 12-char `token_prefix`; `label <= 64` chars | `pabantay-cli-pair`, `astewrist.mjs`, SQL `0001` |
| **Activity Log (`pabantay_activity_logs`)** | `category`, `severity` | `text`, Required | `category IN ('sessions','jobs','alerts','devices')`; `severity IN ('info','success','warning','critical')` | Zod, SQL `0001` |
| **PDF Access (`pabantay_pdf_access` & `_links`)** | `status`, `requested_file`, `filename`, transitions | `text`, Required | `status IN ('pending','approved','denied','revoked')`; filename `~ '^[a-z0-9-]{1,100}[.]pdf$'` and must exist in `storage.objects` under `pabantay_reviewer/third-year-second-sem/`; `pabantay_pdf_decide` enforces valid transitions (`approve` from `pending/denied/revoked`; `deny` from `pending`; `revoke` from `approved`) with optimistic `expected` check | SQL `0005`, `0007`, `pabantay-reviewer-pdf` |

### 3.2 Data Security and Privacy Requirements

1. **Row-Level Security (RLS) & Domain Isolation:**
   - Every one of the `10` `pabantay_*` PostgreSQL tables shall enforce `ENABLE ROW LEVEL SECURITY`.
   - The `8` user-accessible tables (`pabantay_profiles`, `pabantay_devices`, `pabantay_sessions`, `pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`, `pabantay_cli_pairing_codes`, `pabantay_cli_tokens`) enforce dual-layer authorization: permissive owner policies using `(select auth.uid())` (single PostgreSQL initPlan evaluation) AND restrictive `pabantay_cvsu_only` policies (`0002`) verifying `(select auth.jwt() ->> 'email') ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$'`.
   - Governance tables `pabantay_pdf_access` and `pabantay_pdf_links` revoke all direct `public`, `anon`, and `authenticated` table privileges; reads and state transitions execute exclusively via hardened `SECURITY DEFINER` RPCs with `set search_path = ''`.
2. **Multi-Layered Administrative Access Control:**
   - Administrative RPCs (`pabantay_admin_summary`, `pabantay_admin_dashboard`, `pabantay_admin_account`, `pabantay_pdf_decide`) verify six concurrent server-side predicates: (a) pinned authorized Auth user UUID, (b) confirmed non-deleted, non-banned email account, (c) server-managed `raw_app_meta_data @> '{"pabantay_admin":true}'` (never user-writable metadata), (d) active non-expired `auth.sessions` record matching the JWT `session_id`, (e) password login factor (`amr @> '[{"method":"password"}]'`), and (f) exact directory membership scoping on account lookups.
   - The `/admin` client authenticates through an isolated memory-only Supabase client (separate from student storage) and clears sensitive view state on window blur, sign-out, or 10 minutes without a successful refresh. Admin timelines strictly omit CLI command arguments, raw JSON metadata, device hardware IDs, and location subtitles.
3. **Transport, Credential & Workstation CLI Privacy:**
   - All client-to-cloud and CLI-to-cloud traffic shall traverse HTTPS / WSS (TLS 1.3).
   - CLI bearer tokens (`pbt_...`) are generated with 192 bits of cryptographic entropy (`crypto.getRandomValues`), returned in plaintext once during `pabantay-cli-pair` exchange, stored exclusively as SHA-256 hashes in `pabantay_cli_tokens`, and persisted locally in `~/.pabantay/config.json` via atomic temporary-file write and rename inside a `0700` directory with POSIX `0600` file permissions.
   - `astewrist.mjs` spawns child commands with `shell: false`, blocks HTTP redirects (`redirect: 'error'`), enforces a 7-second request timeout, and transmits strictly the executable basename (`basename(args[0])`), hostname, random job UUID, 15-second heartbeats, and numeric exit status. Command arguments, source code, environment variables, and terminal stdout/stderr never leave the student's laptop.
4. **Private Lecture PDF Content Protection:**
   - Private bucket `pabantay_reviewer` has zero direct client Storage policies (`drop policy pabantay_reviewer_read` in `0005`).
   - All PDF requests traverse `pabantay-reviewer-pdf`, which authenticates the caller JWT through PostgREST via `pabantay_pdf_reader()`, verifies active verified CvSU status and `approved` PDF access, enforces non-cacheable server-controlled delivery (60-second signed-link TTL in the `0005`/`0007` contract and dynamic per-page diagonal watermark `${email} · ${accessedAt}` via `pdf-lib` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` in the local signer), and atomically records filename issuance in `pabantay_pdf_links` via `service_role`-only `pabantay_record_pdf_link` without storing signed URLs.
5. **Guest Mode Isolation:**
   - Guest users operate with `cloudUserId === null`, zero Supabase reads/writes, zero `AsyncStorage` study writes, and full in-memory reset prior to signing into a verified CvSU account.
6. **Republic Act No. 10173 (Philippine Data Privacy Act of 2012) Compliance:**
   - **Transparency & Informed Consent:** Bilingual (EN/FIL) Privacy Policy and Terms (`legalCopy.ts`) are displayed prior to signup and permanently accessible in Settings; signup explicitly communicates agreement to Terms and acknowledgment of the Privacy Policy (including PDF watermarking and access logging).
   - **Legitimate Purpose & Proportionality (Data Minimization):** Only institutional email, display name, course, user preferences, focus/job alert telemetry, and PDF access governance records are collected; CLI arguments/output and unnecessary student PII are never transmitted.
   - **Data Subject Rights:** Students may use Guest Mode without creating an account, revoke paired CLI hosts in Settings, and request access, copies, correction, deletion, objection, or withdrawal of consent via the project team, with explicit notice of their statutory right to file a complaint with the Philippine National Privacy Commission (NPC).

### 3.3 Data Retention and Backup Requirements

#### Table 3. Data Retention Matrix Across Client and Cloud Tiers

| Data Tier | Storage Location | Retention Lifecycle | Deletion / Purge Mechanism |
| :--- | :--- | :--- | :--- |
| **Guest Session & Study State** | Volatile client RAM (Zustand memory only) | Current browser tab / app session only | Automatically cleared on close, reload reset, or account login |
| **Signed-In Local Study Journal** | Device `AsyncStorage` (`pabantay:study:v1:<uid>`) | Retained locally on device until cleared | Cleared via browser/app site-data wipe; isolated per user UID on shared devices |
| **CLI Pairing Codes (`pabantay_cli_pairing_codes`)** | Supabase PostgreSQL 17 | 10-minute validity (`expires_at`); superseded on new code request | Unconsumed user codes deleted when minting a new code; consumed codes expire immediately on exchange |
| **CLI Bearer Tokens (`pabantay_cli_tokens`)** | Supabase PostgreSQL 17 (SHA-256 hash) | Active until student revokes host or account is deleted | Self-service revocation (`revoked_at`) in `/laptop-cli`; cascading delete on `auth.users` removal |
| **Cloud Operational & Governance Rows** (`profiles`, `devices`, `sessions`, `jobs`, `alerts`, `activity_logs`, `pdf_access`, `pdf_links`) | Supabase PostgreSQL 17 | Persisted indefinitely for signed-in student history & PDF auditability | **No automated scheduled cloud retention/purge cron job is configured in SE I.** Signing out leaves cloud rows intact; removal occurs via administrator-executed account deletion (`ON DELETE CASCADE` from `auth.users`) or manual row cleanup |

#### Backup Strategy & Recovery Procedures

- **Cloud Database Backups:** Supabase Cloud executes managed daily automated backups of PostgreSQL 17 for project `ginpooevqszyhvwvnqct`. Any restoration operation shall verify strict table-level isolation so legacy Pagising tables remain unmodified.
- **Version-Controlled Schema & Codebase Backups:** The GitHub repository (`https://github.com/Gianeuz/Astewrist`) maintains full Git history for all SQL migrations (`0001`–`0007`), Edge Functions, TypeScript packages, bundled study decks (`56` lessons, `459` checkpoints, `515` prompts), and automated tests.
- **Offline Private PDF Master Archive:** The 61 original lecture PDFs (`941` pages; 62 Storage objects including the two-part 41-page split of the 82-page COSC 95 compilation) are backed up outside Git in an authorized local archive (`~/Documents/CvSU-3.2-PDFs/`) to prevent accidental public repository exposure while enabling rapid Storage re-seeding.
- **Recovery Procedures:**
  1. *Database Recovery:* Restore `pabantay_*` tables from the latest Supabase daily snapshot or replay verified migrations (`0001`, `0002`, `0004`, `0005`, `0006`, `0007` — explicitly omitting superseded `0003` per `INFRA_AND_DEPLOY.md`) into a staging/recovery instance, then verify RLS policies and RPC grants.
  2. *Web Application Rollback:* Promote the prior verified `READY` deployment in Vercel Dashboard (`prj_1W9vZmvfkDsy4ozWaIgLmsBr8YPF`) for near-instant rollback of `https://pabantay.vercel.app`.
  3. *Private Storage Recovery:* Re-upload objects from the offline master archive to private bucket `pabantay_reviewer` under prefix `third-year-second-sem/` and verify zero direct client Storage policies exist.
  4. *Compromised Credential Recovery:* Students immediately revoke affected CLI hosts in `/laptop-cli` (setting `revoked_at`), rotate passwords via `/login` recovery, and generate fresh 6-digit pairing codes.

---

## 4. System Features and Requirements

### 4.1 Functional Requirements

All 34 functional requirements are organized into seven traceable feature areas, formulated with RFC 2119 mandatory phrasing (`shall`), MoSCoW priority, and explicit verification methods.

#### 4.1.1 Authentication, CvSU Access Control & Guest Mode (`FR-AUTH-01` – `FR-AUTH-05`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-AUTH-01** | The system shall restrict student account registration, verification resend, and cloud sign-in to email addresses matching the `@cvsu.edu.ph` institutional domain (local-part `<= 64` characters) with confirmed email verification (`email_confirmed_at IS NOT NULL`). | Must | Unit Test / Inspection (SQL `0002`, `cvsu.ts`) |
| **FR-AUTH-02** | The system shall provide a password recovery workflow for verified `@cvsu.edu.ph` accounts that sends a reset link targeting the `/login` web callback and executes the password update inside an isolated memory-only recovery session. | Must | Demonstration (Web) |
| **FR-AUTH-03** | The system shall provide a frictionless Guest Mode ("Skip for now") from `/welcome` that grants immediate local access to focus sessions, academic reviewer study tools, lesson games, and the custom exam builder using volatile RAM only, with zero cloud reads or writes and full state reset prior to account attachment. | Must | Unit Test / Demonstration |
| **FR-AUTH-04** | The system shall persist onboarding completion status per authenticated user in device storage so returning verified sessions bypass `/welcome` and route directly to the primary application tabs. | Should | Demonstration (Web/Mobile) |
| **FR-AUTH-05** | The system shall perform a complete local state reset upon sign-out—clearing active auth tokens, detaching Supabase Realtime subscriptions, resetting volatile in-memory state, and keeping device study caches strictly namespaced by user UID (`pabantay:study:v1:<uid>`). | Must | Integration Test / Demonstration |

#### 4.1.2 Focus Sessions, Modes & Rapid-Tap Replacement Guards (`FR-SESS-06` – `FR-SESS-10`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-SESS-06** | The system shall provide four selectable focus session modes in a 2×2 grid (`Deep Work` default, `Quiz/Exam`, `Overnight`, and `Build`) supporting target durations of `1–720` minutes, optional Pomodoro focus blocks (`5–90` min) and breaks (`1–20` min), and nine synthetic ambient audio loops (`Rain`, `Ocean`, `Forest`, `Stream`, `Campfire`, `Café`, `Brown noise`, `Pink noise`, `White noise`). | Must | Unit Test (`focus.test.ts`) / Demonstration |
| **FR-SESS-07** | The system shall require a non-empty user-entered session name on the Start Session screen (assisted by three mode-contextual one-tap quick-fill suggestion chips), while allowing one-tap `Quick focus` launch from Home carrying the Welcome preview duration (or 25-minute default) with an editable name and `Customize` option. | Must | Unit Test / Demonstration |
| **FR-SESS-08** | The system shall split `Overnight` mode into two independent presets—`Power nap` (displaying live midnight-safe wake time, suppressing all pre-wake check-ins and pre-end warnings, and triggering Stage 1→2→3 wake escalation only upon target completion) and `Stay awake` (maintaining configurable `5–60` min check-ins)—with midnight-safe next-alert calculation (`getNextScheduledAlert`) across pause and resume intervals. | Must | Unit Test (`focus.test.ts`, `core.test.ts`) |
| **FR-SESS-09** | The system shall enforce a `<600 ms` rapid-tap duplicate-start guard and display a `SessionReplaceModal` (`Resume Active`, `End and start`, `Cancel`) whenever a user attempts to launch a new focus session while another session is already active, preventing silent overwrites. | Must | Unit Test (`sessionGuards.test.ts`) / Demonstration |
| **FR-SESS-10** | The system shall schedule periodic `Deep Work` wellness nudges (20-20-20 eye breaks every `5–60` min and hydration/posture reminders every `15–120` min when Pomodoro blocks are not active) and display an isolated active timer / mini-timer accessible inside the Academic Reviewer tab. | Should | Unit Test / Demonstration |

#### 4.1.3 Multi-Channel Alert Output, Escalation & BLE GATT Simulator (`FR-ALRT-11` – `FR-ALRT-16`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-ALRT-11** | The system shall support four selectable alert output modes (`BLE Wristband`, `Phone Vibration`, `Earbuds Chime` with three tone styles—`Soft Chime`, `Clear Ping`, `Deep Pulse`—at `45%`, `70%`, or `100%` volume, and `Phone + Earbuds`), resolved through a single authoritative routing engine (`resolveEffectiveAlertOutput`) across setup, active session, alert overlays, and playback. | Must | Unit Test (`core.test.ts`) / Demonstration |
| **FR-ALRT-12** | The system shall strictly guarantee zero audio playback (`willPlayAudio = false`) during `Quiz/Exam` (`lab_exam`) sessions regardless of the selected output channel, routing alerts exclusively to a connected wristband, silent phone vibration (with `Test vibration` and honest tab-visibility/browser-support notices), or visual-only fallback. | Must | Unit Test (`core.test.ts`) / Demonstration |
| **FR-ALRT-13** | The system shall execute a deterministic three-stage alert escalation engine stepping unacknowledged escalating alerts from Stage 1 (Gentle Pulse) to Stage 2 (Stronger Pulse, `+30s`) to Stage 3 (Continuous Buzz, `+30s`), followed by phone fallback escalation (`+45s`) when enabled, while allowing higher-priority alerts (`1..6`) to preempt lower-priority alerts. | Must | Unit Test (`core.test.ts`) |
| **FR-ALRT-14** | The system shall implement six distinct haptic rhythm patterns (`WELLNESS_NUDGE`, `TIMER_JOB_WAKEUP`, `JOB_CRASH_ERROR`, `FIND_WRISTBAND`, `LOW_BATTERY`, `CONNECTION_LOST`), synchronized earbud tone schedules (`buildToneSchedule`), and user motor-strength scaling (`25–100%` with a `65%` minimum floor for critical priority `>=5` alarms). | Must | Unit Test (`core.test.ts`) / Inspection |
| **FR-ALRT-15** | The system shall allow explicit alert acknowledgment via wristband tap (`TAP_EVENT_CHAR_UUID`) or mobile/web UI confirmation (`"I'm awake"`, `"Break taken"`, `"Checking error"`), immediately dispatching a stop command frame (`intensity = 0, repeat = 0`), logging the confirmation, and resuming any queued lower-priority active alert. | Must | Unit Test (`core.test.ts`, `ble.test.ts`) |
| **FR-ALRT-16** | The system shall abstract wearable communication behind the `HardwareTransport` interface supporting `SimulatedBleTransport` (controlled via Settings → Capstone & Developer Tools → Demo Control Deck), optional browser Web Bluetooth pairing (`browserBand.ts`) transmitting 4-byte GATT frames, and a Phase 4 `RealBleTransport` adapter stub. | Must | Unit Test (`ble.test.ts`) / Demonstration |

#### 4.1.4 Academic Reviewer, Search, Spaced Review & Lesson Games (`FR-REV-17` – `FR-REV-22`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-REV-17** | The system shall organize the Academic Reviewer into a two-segment hub (`Subjects` and `Practice & Tools`) covering all seven BSCS 3-2 subjects (`COSC 90`, `COSC 95`, `COSC 106`, `DCIT 60`, `GNED 09`, `ITEC 85`, `MATH 4`), encompassing `56` lesson groups, `459` ordered checkpoints with page ranges, and `515` flashcard/quiz prompts. | Must | Inspection / Demonstration |
| **FR-REV-18** | The system shall provide lazily indexed full-text study search (`searchStudyLibrary`) across subject codes/titles, lesson titles/filenames, flashcard terms/aliases, and question text—returning exact-first grouped lesson matches with match counts and a direct `Practice` launch while never exposing hidden quiz answers. | Must | Unit Test / Demonstration |
| **FR-REV-19** | The system shall separate lesson coverage, accuracy, and mistakes (`lessonProgress`: `Not started` vs `attempted · correct · Last quiz`), provide inline `Retry N` missed-only practice without inflating unique question attempts, and display real spaced missed-review wait intervals (`missedReviewStatus`) on Home and Daily Brief rather than premature "All caught up" states. | Must | Unit Test (`model.test.ts`) / Demonstration |
| **FR-REV-20** | The system shall render structured post-quiz diagnostic feedback (`summarizeQuizOutcome`) upon quiz completion displaying numeric score, strength topics guarded by a `>=2`-question threshold (with single-item caution note), weak topics needing review, labeled estimated practice time (`~X min`), and a `Practice weak areas` action. | Should | Unit Test (`model.test.ts`) / Demonstration |
| **FR-REV-21** | The system shall deliver six interactive Lesson Games (`Case Sort`, `Word Forge`, `Letter Rescue`, `Concept Hunt`, `Spot the Swap`, `Reason Builder`), `Lesson Quest` (interleaving `224` application sorting examples across all `56` lessons), and `Boss Battle` (unresolved card queue, energy-funded heal/wrong-choice removal, 3-heart rebuild, and `50%`/`75%`/`100%` three-star best scores). | Should | Demonstration (Web/Mobile) |
| **FR-REV-22** | The system shall maintain spaced-review card marks (`tries`, `right`, `last`, `due`, `interval`, `level`), confidence ratings, lesson and question bookmarks, typed recall with hints, pair matching, and a local Study Tutor utilizing bundled/imported cards with optional on-device browser model fallback. | Should | Unit Test / Demonstration |

#### 4.1.5 Custom Exam Builder & Study Workspace (`FR-EXAM-23` – `FR-EXAM-25`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-EXAM-23** | The system shall provide a protected Custom Exam Builder (`/exam`) supporting blank, preset, and filtered exam authoring across ten question formats—including self-graded written responses, numerical items, editable statistical bar charts (mean, median, range, sum), and weighted graphs (shortest path, minimum spanning tree)—with save, copy, edit, retry-missed, and single resumable attempt persistence. | Must | Demonstration (Web/Mobile) |
| **FR-EXAM-24** | The system shall generate Quick Mock Exams drawing questions without replacement from all seven subjects, one subject, or one lesson, enforcing a persistent wall-clock deadline (`1 minute per question`) that continues elapsing while away from the screen and updating spaced-review marks for unedited single-card items. | Should | Demonstration (Web/Mobile) |
| **FR-EXAM-25** | The system shall integrate a Home Dashboard and Study Workspace providing `Daily Insight & Tasks` (carry-forward tasks, deadlines, due counts), `Recommended next` activity cards (`recommendNextActivity` across `5m | 10m | 15m | 30m | 60m` time buckets with zero-fake-data cold start), unified study/exam `Resume`, TXT/TSV/pasted custom deck import, and an offline PWA shell. | Should | Unit Test (`model.test.ts`) / Demonstration |

#### 4.1.6 Laptop CLI Build Watch, Safety Net & Activity Log (`FR-CLI-26` – `FR-CLI-30`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-CLI-26** | The system shall allow verified students to generate single-use 6-digit CLI pairing codes (`10`-minute expiration) via `pabantay-cli-pair` (`action: "create"`), exchange them from the laptop CLI (`action: "exchange"`) for SHA-256-hashed `pbt_...` bearer tokens saved atomically to `~/.pabantay/config.json` (POSIX `0600`), and revoke paired hosts anytime in `/laptop-cli`. | Must | Integration Test / Inspection |
| **FR-CLI-27** | The system shall provide a zero-dependency Node.js 22 CLI wrapper (`packages/cli/astewrist.mjs`, supporting `pair`, `run`, and `status`) that launches target executables directly (`shell: false`), forwards their exit code, emits `job.started`, `15`-second `job.heartbeat`, and terminal events (`job.completed`, `job.crashed`, `job.cancelled`), and transmits strictly the executable basename without arguments, environment variables, or terminal output. | Must | Integration Test / Inspection (`astewrist.mjs`) |
| **FR-CLI-28** | The system shall ingest authenticated CLI job events via `pabantay-job-events`, upsert `pabantay_jobs` (linking any active session), generate milestone alerts (`TIMER_JOB_WAKEUP` on finishing/completed, `JOB_CRASH_ERROR` Stage 3 on crash) and `pabantay_activity_logs` entries, and push real-time `cli_job_event` broadcasts to `pabantay:user:<uid>`. | Must | Integration Test / Inspection |
| **FR-CLI-29** | The system shall evaluate Safety Net device and run reliability (`evaluateSafetyNet` and `pabantay-heartbeat-sweep`), triggering `CONNECTION_LOST` when a linked wristband disconnects for `>=20s` (suppressed in no-wristband modes) or an active CLI job misses heartbeats for `>45s`, and triggering `LOW_BATTERY` when band or laptop battery falls below `20%` with a `4`-hour cooldown deduplication window. | Must | Unit Test (`core.test.ts`) / Inspection |
| **FR-CLI-30** | The system shall maintain a chronological, date-grouped (`Today`, `Yesterday`, `Earlier`) Activity Log filterable by `All`, `Sessions`, `Jobs`, `Alerts`, and `Devices`, paired with a header Notifications Inbox displaying active alerts, upcoming deadlines, due review cards, and an actionable attention indicator dot. | Must | Demonstration (Web/Mobile) |

#### 4.1.7 Admin Dashboard & Private Lecture PDF Governance (`FR-ADM-31` – `FR-ADM-34`)

| Req ID | Requirement Statement | Priority | Verification |
| :--- | :--- | :--- | :--- |
| **FR-ADM-31** | The system shall route authorized administrators through an isolated memory-only Supabase session into `/admin` only after server-side validation of the pinned Auth UUID, confirmed email, `pabantay_admin` app metadata, active password-authenticated session, and live dashboard RPC success, automatically clearing the admin view on window blur, sign-out, or 10 minutes without a successful refresh. | Must | Inspection (SQL `0004`/`0005`) / Demonstration |
| **FR-ADM-32** | The system shall furnish administrators with aggregate system totals and a searchable read-only account directory (`pabantay_admin_dashboard`) plus on-demand per-account inspection (`pabantay_admin_account`) returning profile metadata, entity counts, PDF access status, and up to `50` sanitized recent timeline records without exposing CLI command arguments, raw metadata, device IDs, or location subtitles. | Must | Inspection (SQL `0006`/`0007`) / Demonstration |
| **FR-ADM-33** | The system shall enforce a per-student, library-wide private lecture PDF approval workflow (`pabantay_pdf_status`, `pabantay_request_pdf`, `pabantay_pdf_decide`) where verified students submit a request recording the requested filename, and administrators approve (granting access to all `61` PDFs), deny, revoke, or reconsider access with optimistic expected-status concurrency protection and 5-link recent history inspection. | Must | Inspection (SQL `0005`/`0007`) / Demonstration |
| **FR-ADM-34** | The system shall deliver private lecture PDFs exclusively via the server-side `pabantay-reviewer-pdf` Edge Function after `pabantay_pdf_reader()` confirms an active verified CvSU session and `approved` status, applying short-lived non-cacheable server delivery (`60s` signed TTL / `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, per-page diagonal `${email} · ${accessedAt}` watermark) and recording every filename issuance in `pabantay_pdf_links` via `pabantay_record_pdf_link`. | Must | Inspection (`pabantay-reviewer-pdf`, SQL `0007`) |

---

### 4.2 Non-Functional Requirements

#### Table 4. Non-Functional Requirements & Measurable Verification Targets

| Req ID | Category | Requirement Statement & Measurable Target | Priority | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-PERF-01** | Performance | Active focus session countdowns shall produce `0` non-timer DOM mutations per 15-second observation window (achieved by isolating 1-second countdowns into leaf components and minute-granular subscriptions on Dashboard/Brief). | Must | Browser Telemetry (Headless Chromium `390×844`) |
| **NFR-PERF-02** | Performance | Local indexed full-text study search (`searchStudyLibrary`) shall return ranked grouped results across all `56` lessons and `515` prompts in `< 100 ms` on mid-range mobile browsers. | Must | Unit Test / Browser Benchmark |
| **NFR-PERF-03** | Performance | Interactive UI transitions (`SegmentedControl`, `ProgressBar`, `Ring`, `SwipeCard`, zero-reflow CSS Grid / Reanimated `Disclosure`, overlays) shall execute on the compositor/UI thread targeting `60 fps` with `75 ms`/`150 ms` tactile press feedback and zero mid-drag React `setState` re-renders. | Should | Unit Test (`motion.test.ts`, `swipeMath.test.ts`) / Chromium Audit |
| **NFR-PERF-04** | Performance | Cloud CLI job event ingestion (`pabantay-job-events`) shall broadcast `cli_job_event` notifications to subscribed clients in `< 1,000 ms` (p95 under standard HTTPS/WSS connectivity), while `astewrist.mjs` shall enforce a strict `7,000 ms` per-request abort timeout so slow networks never stall local builds. | Must | Integration Test / Inspection (`astewrist.mjs`) |
| **NFR-USAB-05** | Usability & A11y | The system shall support complete runtime bilingual switching between English (`EN`) and Filipino (`FIL`) across primary workflows, onboarding, settings, and legal pages without requiring reload or sign-out. | Must | Demonstration / Inspection (`translations.ts`) |
| **NFR-USAB-06** | Usability & A11y | The system shall provide Midnight Navy Dark Mode (default, `#0A1224`/`#111C36`) and Crisp Light Mode (`#FFFFFF`/`#F8F9FE`) meeting WCAG 2.1 AA text contrast (`>= 4.5:1` normal text, `>= 3:1` large text/UI components), with synchronized browser `theme-color` meta updates. | Must | Inspection (`tokens.ts`) / Demonstration |
| **NFR-USAB-07** | Usability & A11y | All interactive buttons, tabs, toggles, and bookmark controls shall provide `>= 44 × 44 px` hit targets; all text inputs shall use `>= 16 px` font size to prevent iOS Safari auto-zoom; and status indicators shall pair tinted surfaces with text labels (never color-only dots). | Must | Inspection (`ui.tsx`, `controls.css`) / Mobile Audit |
| **NFR-USAB-08** | Usability & A11y | The system shall honor `prefers-reduced-motion` across the launch intro, theme-switch logo rotation, disclosures, switches, and overlays by replacing slides and animated transitions with instant state changes or minimal fades. | Must | Unit Test (`motion.test.ts`) / Browser Telemetry |
| **NFR-REL-09** | Reliability | Core domain state machines, BLE transport simulation, session replacement guards, study analytics, swipe physics, and motion hooks shall pass `100%` of the automated test suite (`126/126` Vitest tests across `16` test files) and `4/4` strict workspace TypeScript checks (`npm test && npm run typecheck`). | Must | Automated CI / Vitest (`126/126`) |
| **NFR-REL-10** | Reliability | The production web application shall generate a deterministic PWA service worker (`scripts/offline.mjs`) from a public asset allowlist enabling offline access to the app shell and bundled study library while strictly excluding signed/watermarked PDFs and authenticated API responses. | Must | Build Verification (`npm run build:web`) / Chrome Offline Reload |
| **NFR-REL-11** | Reliability | Safety Net watchdogs shall detect stale CLI jobs within `45 seconds` of the last 15-second heartbeat (`pabantay-heartbeat-sweep`), flag linked wristband disconnects after `20 seconds`, and apply `4`-hour cooldown deduplication on low-battery (`<20%`) warnings to prevent alert fatigue. | Must | Unit Test (`core.test.ts`) / Inspection |
| **NFR-REL-12** | Reliability | When Web Vibration, Web Audio, or Web Bluetooth APIs are unavailable, blocked, or background-tab-restricted, the system shall degrade gracefully without uncaught exceptions and surface honest channel-capability notices. | Must | Unit Test / Browser Audit |
| **NFR-SEC-13** | Security & Privacy | All `10` `pabantay_*` database tables shall enforce PostgreSQL RLS with zero `anon` privileges, restrictive `@cvsu.edu.ph` domain enforcement on user tables, zero direct client access to `pabantay_pdf_*` or `pabantay_reviewer` Storage, and zero modifications to shared legacy Pagising tables. | Must | SQL Inspection (`0001`–`0007`) |
| **NFR-SEC-14** | Security & Privacy | All network traffic shall use TLS 1.3 (HTTPS/WSS); CLI tokens shall be stored solely as SHA-256 hashes server-side and POSIX `0600` locally (`~/.pabantay/config.json`); and `astewrist.mjs` shall transmit zero command arguments, source paths, or stdout/stderr. | Must | Code Inspection (`astewrist.mjs`, `pabantay-cli-pair`) |
| **NFR-SEC-15** | Security & Privacy | Private lecture PDF access shall guarantee server-enforced attribution (per-page email + UTC watermark / `60s` signed TTL, `Cache-Control: no-store`, mandatory `pabantay_pdf_links` logging), ephemeral Guest RAM isolation, and full RA 10173 bilingual privacy disclosure. | Must | Inspection (`pabantay-reviewer-pdf`, `legalCopy.ts`) |
| **NFR-PORT-16** | Portability | The client codebase (`apps/mobile`) shall build and run across modern desktop/mobile web browsers (PWA), Android, and iOS from a single Expo SDK 58 / React 19.3 / React Native 0.88 source tree. | Must | Build Check (`build:web`, Expo Android/iOS exports) |
| **NFR-PORT-17** | Portability | The Laptop CLI wrapper (`packages/cli/astewrist.mjs`) shall run unmodified on Windows (PowerShell/CMD), macOS (zsh), and Linux (bash) using only Node.js 22+ standard library modules with zero external npm dependencies. | Must | Cross-Platform Test / Code Inspection |
| **NFR-PORT-18** | Maintainability | The monorepo shall isolate pure TypeScript domain logic (`@astewrist/core`), hardware transports (`@astewrist/ble`), CLI execution (`@astewrist/cli`), and UI routes (`apps/mobile/app/`) with strict TypeScript compilation (`tsc --noEmit`) across all four workspaces. | Should | `npm run typecheck` (`4/4` workspaces) |

---

## 5. System Models and Diagrams

### 5.1 Description of Procedures and Functions

Astewrist operates as a four-tier reactive architecture in which pure, deterministic TypeScript state machines mediate every user, timer, hardware, and cloud event:

1. **Presentation & State Orchestration (`apps/mobile`):** Expo Router (`apps/mobile/app/`) renders the Launch Intro, Auth/Welcome gates, Onboarding, 5-Tab Navigation (`Home`, `Start Session`, `Reviewer`, `Activity Log`, `Settings`), and protected stacks (`/active-session/[id]`, `/exam`, `/learning`, `/laptop-cli`, `/wristband-settings`, `/admin`). Central runtime state is orchestrated by `useAstewristStore.ts` (Zustand), while per-user local study persistence is decoupled into `Journal.tsx` / `journalCore.ts` using narrow `useJournalSelector<T>` subscriptions to prevent unnecessary re-renders.
2. **Pure Core Engines & Hardware Transports (`@astewrist/core` & `@astewrist/ble`):**
   - `sessionReducer` computes elapsed/remaining focus/break seconds, midnight-safe `getNextScheduledAlert()`, independent `Power nap` vs `Stay awake` schedules, and CLI job state transitions.
   - `resolveEffectiveAlertOutput` determines the authoritative output channel (`wristband`, `phone_vibrate`, `earbuds_tone`, `phone_and_earbuds`, or `visual_only`), unconditionally locking `Quiz/Exam` to `willPlayAudio = false`.
   - `alertEngineReducer` manages alert queuing, priority preemption (`1..6`), timed escalation (`Stage 1 → 2 → 3 → phone fallback`), and tap/UI acknowledgment.
   - `evaluateSafetyNet` monitors BLE connectivity (`>=20s`), battery thresholds (`<20%`), and CLI heartbeat freshness (`>45s`) with cooldown maps.
   - Output dispatch delegates to `SimulatedBleTransport`, `browserBand.ts` (Web Bluetooth), `webVibration.ts` / `expo-haptics`, and `audio-tones.web.ts` (Web Audio API synth) / `audio-tones.ts` (native `expo-audio` ducking WAVs).
3. **Supabase Cloud Services (PostgREST, RPCs, Edge Functions & Realtime):** Authenticated clients synchronize operational entities (`pabantay_profiles`, `devices`, `sessions`, `jobs`, `alerts`, `activity_logs`) over TLS 1.3 PostgREST under owner + CvSU restrictive RLS, invoke `SECURITY DEFINER` RPCs for PDF governance and `/admin` views, and subscribe to Realtime Postgres Changes (`pabantay_jobs`, `pabantay_alerts`, `pabantay_activity_logs`) plus Broadcast channel `pabantay:user:<uid>`.
4. **Laptop CLI Agent (`packages/cli/astewrist.mjs`):** Exchanges 6-digit pairing codes for scoped `pbt_...` tokens, executes target binaries directly (`shell: false`), emits 15-second heartbeats and terminal exit events to `pabantay-job-events`, and forwards child exit codes cleanly.

#### Table 5. Six Astewrist Haptic Patterns & Synchronized Earbud Tone Specifications (`packages/core/src/haptics/patterns.ts`)

| Pattern ID | GATT Code | Priority | Glyph | Escalating / Repeat | Base Intensity (S1 / S2 / S3) | Waveform (ms) S1 → S3 | Primary Earbud Cue (Hz, S1→S3) & Feel |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| `WELLNESS_NUDGE` | `0x01` | 1 | `• •` | No / No | `45% / 55% / 65%` | `[80,110,80]` → `[120,90,120]` | `494/622` → `554/698` Hz · Gentle double tap (eye/hydration/Pomodoro) |
| `LOW_BATTERY` | `0x02` | 2 | `• •` | No / No | `65% / 65% / 75%` | `[120,150,120]` → `[140,130,140]` | `470/380` → `480/370` Hz (glide `0.96`) · Two short buzzes (`<20%`) |
| `TIMER_JOB_WAKEUP` | `0x03` | 3 | `• ◦ • ◦ ◦` | Yes / Yes | `40% / 72% / 100%` | `[120,600,120]` → `[340,120,340,120,420]` | `440/465` → `620/665/720` Hz (glide `1.03`) · Slow pulses building stronger |
| `CONNECTION_LOST` | `0x04` | 4 | `————` | No / No | `85% / 85% / 90%` | `[850]` → `[950]` | `365` → `350` Hz (glide `0.84`) · One long buzz (band/heartbeat lost) |
| `JOB_CRASH_ERROR` | `0x05` | 5 | `! ! !` | No / Yes | `95% / 95% / 100%` | `[100,80,100,80,160]` → `[120,70,120,70,200]` | `680/640/520` → `740/680/540` Hz · Sharp triple pulse (build/ML crash) |
| `FIND_WRISTBAND` | `0x06` | 6 | `≈≈≈≈≈` | No / Yes | `100% / 100% / 100%` | `[250,80,250,80,250]` → `4×260` | `740/590/740` → `790/620` Hz · Rapid locator pulses (highest priority) |

#### Table 6. BLE GATT Contract (`ASTEWRIST_BLE_GATT`) & 4-Byte Binary Command Frame

| Identifier / Byte | Value / Bit Layout | Direction & Function |
| :--- | :--- | :--- |
| `SERVICE_UUID` | `6e400001-b5a3-f393-e0a9-e50e24dcca9e` | Primary Astewrist Nordic UART-derived BLE GATT service |
| `HAPTIC_CMD_CHAR_UUID` | `6e400002-b5a3-f393-e0a9-e50e24dcca9e` | Phone/Web → Band (`Write`): 4-byte haptic command or stop frame |
| `TAP_EVENT_CHAR_UUID` | `6e400003-b5a3-f393-e0a9-e50e24dcca9e` | Band → Phone/Web (`Notify`): single/double wristband tap acknowledgment |
| `BATTERY_SERVICE_UUID` | `0000180f-0000-1000-8000-00805f9b34fb` | Standard Bluetooth SIG Battery Service |
| `BATTERY_LEVEL_CHAR_UUID` | `00002a19-0000-1000-8000-00805f9b34fb` | Band → Phone/Web (`Read/Notify`): uint8 battery percentage (`0..100`) |
| **4-Byte Command Frame** | `[Byte 0: patternCode (0x01–0x06), Byte 1: intensityPct (0–100), Byte 2: stage (1–3), Byte 3: flags (bit 0 = repeat)]` | Encoded by `encodeGattHapticFrame()`; sending `[patternCode, 0, stage, 0]` halts active vibration immediately upon acknowledgment |

#### Table 7. Deployed Supabase Edge Functions (`supabase/functions/`)

| Edge Function | HTTP & `verify_jwt` | Caller Auth Mechanism | Core Processing & Side Effects |
| :--- | :--- | :--- | :--- |
| `pabantay-cli-pair` | `POST` · `verify_jwt: false` | `create`: Verified `@cvsu.edu.ph` user JWT · `exchange`: 6-digit single-use pairing code | `create` mints 6-digit code (`10`-min TTL) in `pabantay_cli_pairing_codes`; `exchange` atomically consumes code, mints `pbt_...` token (SHA-256 hash stored in `pabantay_cli_tokens`), logs paired host in `pabantay_activity_logs`. |
| `pabantay-job-events` | `GET`, `POST` · `verify_jwt: false` | `Authorization: Bearer pbt_...` (SHA-256 lookup + non-revoked + verified CvSU owner) OR verified user JWT | `GET` returns up to 10 active jobs (`astewrist status`); `POST` validates event payload, upserts `pabantay_jobs`, inserts alerts/logs on start/finishing/completed/crashed, and broadcasts `cli_job_event` to `pabantay:user:<uid>`. |
| `pabantay-heartbeat-sweep` | `POST` · `verify_jwt: true` | User JWT (scoped to caller) or `service_role` (global sweep) | Finds `running`/`finishing` jobs with `last_heartbeat_at < now - 45s`, marks status `heartbeat_lost`, inserts Stage 3 `CONNECTION_LOST` alert and critical device log entry. |
| `pabantay-reviewer-pdf` | `POST` · `verify_jwt: false` | Caller JWT forwarded to PostgREST RPC `pabantay_pdf_reader()` (verifies live session, verified CvSU email, and `approved` PDF status) | Downloads private PDF from `pabantay_reviewer/third-year-second-sem/<file>`, enforces server-controlled non-cacheable delivery (`60s` signed TTL / `pdf-lib` diagonal `${email} · ${accessedAt}` watermark, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`), and logs issuance via `service_role`-only `pabantay_record_pdf_link`. |

### 5.2 Use Case Diagram

Figure 1 illustrates the formal UML Use Case Diagram of Astewrist, capturing the system boundary across the Expo mobile/web client, Node 22 CLI agent, and Supabase Cloud backend. Five actors interact with 14 core use cases: **Guest Student** accesses local study, search, custom/mock exam, and focus session workflows; **Verified CvSU Student** generalizes Guest Student (inheriting all local capabilities) while adding authenticated cloud sync, Activity Log & Daily Insight persistence, private lecture PDF requests/viewing, and 6-digit Laptop CLI pairing; **Laptop CLI Agent (`astewrist.mjs`)** collaborates on CLI pairing and automated build/heartbeat reporting; **BLE / Audio / Haptic Device** delivers multi-channel alerts and tap confirmations; and **DCS / System Administrator (`pabantay_admin`)** inspects the read-only student directory and governs private PDF access decisions. Mandatory `<<include>>` dependencies bind authenticated features to verified `@cvsu.edu.ph` sign-in and focus sessions to alert output configuration, while conditional `<<extend>>` dependencies trigger escalating alerts during active sessions or build events and extend directory inspection into PDF approval/revocation actions.

![Figure 1. Astewrist Formal UML Use Case Diagram.](../diagrams/11-use-case-diagram.png)

#### 5.2.1 User Classes and Characteristics

#### Table 8. Astewrist User Classes and Characteristics

| User Class | Frequency of Use | Technical Expertise | Privilege Level | Primary Responsibilities / Features |
| :--- | :--- | :--- | :--- | :--- |
| **Guest Student** *(Unauthenticated / Local)* | Occasional to daily (trial, quick review, or offline study) | Low to moderate (smartphone / web browser literacy) | Anonymous local (RAM-only; zero cloud read/write) | Launch focus sessions (with software alerts), browse 7-subject reviewer, run full-text concept search, play 6 Lesson Games & Boss Battle, build/take temporary custom/mock exams; prompted to sign in for private PDFs or cloud sync. |
| **Verified CvSU BSCS Student** *(`@cvsu.edu.ph`)* | Daily (classes, lab exams, study reviews, overnight sprints) | Moderate to high (CS undergraduate, web/mobile fluency) | Authenticated Student (owner + restrictive CvSU RLS) | All Guest capabilities plus persistent per-user local study journal (`AsyncStorage`), cloud-synced profile/sessions/alerts/activity log, Daily Insight tasks, single library-wide private lecture PDF access request & watermarked reading. |
| **CLI / Developer Power User** *(Verified Student + Laptop)* | Several times per week (builds, test suites, ML training runs) | High (terminal, Node.js 22, Git, SSH/Python workflows) | Authenticated Student + scoped revocable `pbt_...` CLI token | Generate 6-digit pairing codes in `/laptop-cli`, pair Windows/macOS/Linux laptops via `astewrist pair`, wrap long-running commands with `astewrist run`, receive sub-second crash/completion/45s-heartbeat alerts, and revoke paired hosts. |
| **DCS / System Administrator** *(`pabantay_admin`)* | Periodic (enrollment waves, exam weeks, audit reviews) | Moderate to high (academic governance & system oversight) | Elevated Isolated Admin (pinned UUID + `pabantay_admin` + password session) | Authenticate into memory-only `/admin` dashboard, monitor aggregate system counts, search student directory, inspect per-account 50-record sanitized timelines, and approve, deny, revoke, or reconsider student private lecture PDF access. |

### 5.3 Entity Relationship Diagram (ERD)

Figure 2 presents the Crow's Foot Entity Relationship Diagram of the Astewrist relational schema in PostgreSQL 17, anchored on Supabase `auth.users(id)` and comprising **10 isolated `pabantay_*` tables** (`migrations 0001, 0002, 0005, 0007`). All child records cascade cleanly upon user account deletion (`ON DELETE CASCADE`), while cross-entity contextual links (`pabantay_jobs.session_id`, `pabantay_alerts.{session_id, device_id, job_id}`, and `pabantay_pdf_access.decided_by`) use nullable foreign keys with `ON DELETE SET NULL` to preserve historical alert and audit records when auxiliary rows are removed.

![Figure 2. Astewrist Relational Database Schema (Crow's Foot ERD).](../diagrams/12-erd-diagram.png)

#### Table 9. Live PostgreSQL 17 Schema Inventory (`auth.users` + 10 `pabantay_*` Tables)

| Table Name | Primary / Unique Keys | Foreign Keys & Delete Rule | RLS Policy & Access Scope | Realtime | Role / Purpose |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `auth.users` *(Supabase Auth)* | PK `id (uuid)` · UQ `email` | — | Managed by Supabase Auth (`auth.uid()` anchor) | No | Institutional identity, email confirmation, `raw_app_meta_data` (`pabantay_admin`), sign-in audit |
| `pabantay_profiles` | PK `id (uuid)` | FK `id -> auth.users(id)` `CASCADE` | Owner `SELECT/INSERT/UPDATE` + restrictive `pabantay_cvsu_only` | No | Student display name, course, locale (`en`/`fil`), theme, vibration strength (`25..100`), safety/fallback flags |
| `pabantay_devices` | PK `id (uuid)` · UQ `(user_id, mac_or_sim_id)` | FK `user_id -> auth.users(id)` `CASCADE` | Owner `ALL` + restrictive `pabantay_cvsu_only` | No | Paired wristband and historical BLE device telemetry (kind, battery, RSSI, last seen) |
| `pabantay_sessions` | PK `id (uuid)` | FK `user_id -> auth.users(id)` `CASCADE` | Owner `ALL` + restrictive `pabantay_cvsu_only` | No | Cloud-synced focus sessions (mode, title, lifecycle status, `config_json`, start/target/end timestamps) |
| `pabantay_jobs` | PK `id (uuid)` · UQ `(user_id, external_job_id)` | FK `user_id -> auth.users` `CASCADE`; FK `session_id -> pabantay_sessions` `SET NULL` | Owner `ALL` + restrictive `pabantay_cvsu_only` | **Yes** | Tracked Laptop CLI build/ML runs (basename command, host, status, progress, exit code, `last_heartbeat_at`) |
| `pabantay_alerts` | PK `id (uuid)` | FK `user_id -> auth.users` `CASCADE`; nullable FKs `session_id`, `device_id`, `job_id` `SET NULL` | Owner `ALL` + restrictive `pabantay_cvsu_only` | **Yes** | Escalating alerts (pattern ID, stage `1..3`, active/ack/escalated status, `ack_source`, timestamps) |
| `pabantay_activity_logs` | PK `id (uuid)` | FK `user_id -> auth.users(id)` `CASCADE` | Owner `ALL` + restrictive `pabantay_cvsu_only` | **Yes** | Chronological filterable event feed (`sessions`, `jobs`, `alerts`, `devices`) with severity & JSON metadata |
| `pabantay_cli_pairing_codes` | PK `code (text[6])` | FK `user_id -> auth.users(id)` `CASCADE` | Owner `SELECT/INSERT/DELETE` + restrictive `pabantay_cvsu_only` | No | Short-lived (`10`-min) single-use 6-digit pairing codes minted by app and consumed atomically by CLI |
| `pabantay_cli_tokens` | PK `id (uuid)` · UQ `token_hash` | FK `user_id -> auth.users(id)` `CASCADE` | Owner `SELECT/UPDATE` + restrictive `pabantay_cvsu_only` | No | Scoped SHA-256-hashed `pbt_...` bearer tokens per paired laptop with `last_used_at` and `revoked_at` |
| `pabantay_pdf_access` | PK `user_id (uuid)` | FK `user_id -> pabantay_profiles` `CASCADE`; FK `decided_by -> auth.users` `SET NULL` | RLS enabled; **zero direct client grants** (`SECURITY DEFINER` RPCs only) | No | Library-wide student PDF approval state (`pending`/`approved`/`denied`/`revoked`), `requested_file`, decision audit |
| `pabantay_pdf_links` | PK `id (bigint identity)` | FK `user_id -> pabantay_pdf_access` `CASCADE` | RLS enabled; **zero direct client grants** (`service_role` insert / admin RPC read) | No | Append-only audit log of every private lecture PDF filename issued to an approved student (no URLs stored) |

### 5.4 Activity Diagram

Two formal swimlane UML Activity Diagrams model the critical real-time operational workflows of Astewrist.

#### Activity Diagram 1: Focus Session Lifecycle & Escalating Multi-Channel Alert Flow

Figure 3 traces the runtime lifecycle across four swimlanes (**Student**, **Astewrist App & Core Engine**, **Output [BLE / Phone / Earbuds]**, and **Supabase Realtime & Log**). When a student selects a mode, duration, and session name and taps Start (protected by the `<600 ms` rapid-tap guard), the engine checks whether a session is already running; if so, `SessionReplaceModal` requires an explicit `Resume Active` or `End & Start` choice before proceeding. Once armed, the countdown tracks midnight-safe `getNextScheduledAlert()` while signed-in clients upsert `pabantay_sessions` and listen on `pabantay:user:<uid>`. Upon any checkpoint, Power Nap wake time, or CLI job trigger, `resolveEffectiveAlertOutput()` evaluates the active mode, BLE connection, and platform capabilities—strictly forcing silent vibration or visual-only output (`willPlayAudio = false`) in `Quiz/Exam` mode while dispatching the configured BLE/Phone/Earbuds channel in normal modes. Unacknowledged escalating alerts progress automatically from **Stage 1 (Gentle Pulse, `t = 0s`)** → **Stage 2 (Stronger Pulse, `+30s`)** → **Stage 3 (Continuous Buzz + Phone/Audio Fallback)** until confirmed via wristband tap or UI button, which dispatches the BLE stop frame (`[patternId, 0, stage, 0]`), halts local vibration/audio, and persists the resolved alert and activity log.

![Figure 3. Activity Diagram 1 — Focus Session Lifecycle & Escalating Multi-Channel Alert Flow.](../diagrams/13-activity-session-alert.png)

#### Activity Diagram 2: Private Lecture PDF Governance & Laptop CLI Build Watch Workflows

Figure 4 decomposes two end-to-end cloud-governed workflows side by side:

- **Panel [A] — Verified CvSU Private Lecture PDF Approval (`0005` / `0007`):** When a user opens a lecture PDF in the Reviewer, unauthenticated guests are denied direct access and prompted to sign in with a verified `@cvsu.edu.ph` account. Verified students invoke `pabantay_pdf_status()` (checking active session and profile). If not yet `approved`, `pabantay_request_pdf(filename)` records the requested file in `pabantay_pdf_access` for review in the DCS Administrator `/admin` queue (displaying student email, requested file, and five recent links). An admin decision executes `pabantay_pdf_decide()` to approve access across all `61` PDFs or deny/revoke access. Approved reads invoke `pabantay-reviewer-pdf`, which verifies authorization via `pabantay_pdf_reader()`, produces the protected attributed document (short-lived `60s` signed / dynamically watermarked `Cache-Control: no-store` PDF), logs the filename in `pabantay_pdf_links` via `pabantay_record_pdf_link`, and renders the document inline.
- **Panel [B] — Laptop CLI Pairing & 45s Heartbeat Safety Net (`astewrist.mjs`):** A signed-in student generates a 6-digit code in Settings → Laptop CLI (`10`-minute TTL via `pabantay-cli-pair` `create`) and executes `astewrist pair <code>` on their laptop (`exchange`). Invalid, consumed, or expired codes return HTTP `404`/`409`/`410`; valid codes mint a `pbt_...` bearer token whose SHA-256 hash is stored in `pabantay_cli_tokens` while the CLI atomically writes the token to `~/.pabantay/config.json` (POSIX `0600`). Running `astewrist run <prog>` spawns the executable directly (`shell: false`, basename only, zero args/stdout), posting `job.started` and `15`-second heartbeats to `pabantay-job-events` for live WSS dashboard updates. If heartbeats go stale (`>45s`), `pabantay-heartbeat-sweep` marks the job `heartbeat_lost` and triggers a Stage 3 `CONNECTION_LOST` Safety Net alarm; otherwise, child exit or signal emits a terminal event (`completed`, `crashed`, or `cancelled` + `exitCode`), triggering `TIMER_JOB_WAKEUP` or `JOB_CRASH_ERROR` until student confirmation.

![Figure 4. Activity Diagram 2 — Private Lecture PDF Governance & Laptop CLI Build Watch Workflows.](../diagrams/14-activity-auth-pdf-cli.png)

---

## 6. Appendices

### Appendix A: Intended Audience and Reading Suggestions

#### Table 10. Stakeholder Reading Guide for Astewrist SRS Version 1.1

| Stakeholder Group | Primary Focus | Recommended Reading Path | Key Decision / Action Supported |
| :--- | :--- | :--- | :--- |
| **Prof. Coleen Creus / Academic Evaluators** | Scope alignment, CvSU SRS compliance, verifiable objectives, and traceability to live deliverables | Cover, TOC/Revision History → §1.2–1.3 → §2.2 → §4.1–4.2 → §5.2–5.4 | COSC 70 grading, scope verification, and rubric evaluation against live repository artifacts |
| **Software Developers (Frontend, Backend, BLE, CLI)** | Exact schemas, constraints, GATT payloads, Edge Functions, RLS guards, and state-machine contracts | §2.1, §2.3 → §3.1–3.2 → §4.1 → §5.1, §5.3–5.4 | Code maintenance, bug triage, Phase 3 CLI completion, and Phase 4 ESP32/nRF52 BLE integration |
| **System Analysts & Architects** | Problem boundaries, user classes, relational schema, process workflows, and future sync roadmap | §1.3 → §2.1–2.4 → §3.1–3.3 → §5.1–5.4 → Appendix B | Requirements traceability, impact analysis, and follow-up design (`cross-device-sync-proposal.md`) |
| **QA Testers & Verification Engineers** | Testable FR/NFR metrics, boundary validation rules, degradation edge cases, and security checks | §1.1 → §3.1–3.2 → §4.1–4.2 → §5.1, §5.4 | Vitest expansion, physical Android/iOS validation, Web Vibration/Audio/BLE testing, and regression sign-off |
| **BSCS Students & DCS Administrators** | Supported study/focus features, hardware-free setup, CLI privacy guarantees, and PDF governance | §1.3 → §2.2, §2.5 → §3.2–3.3 → §5.2.1 → Appendix B | Informed adoption, privacy assurance under RA 10173, and DCS PDF approval administration |

### Appendix B: Glossary

#### Table 11. Alphabetical Glossary of Technical & Project Terms

| Term / Acronym | Definition in the Astewrist Context |
| :--- | :--- |
| **Activity Log** | Chronological, date-grouped (`Today`, `Yesterday`, `Earlier`) audit feed of `sessions`, `jobs`, `alerts`, and `devices` persisted in `pabantay_activity_logs`. |
| **Astewrist** | Official brand name of the web- and mobile-based focus, multi-channel haptic alert, build monitoring, and academic review companion system (*"Focus on what matters."*). |
| **BLE (Bluetooth Low Energy)** | Low-power wireless personal area network standard used for Astewrist wristband communication (`ASTEWRIST_BLE_GATT` service). |
| **BSCS** | Bachelor of Science in Computer Science degree program at Cavite State University. |
| **CEIT** | College of Engineering and Information Technology at Cavite State University (Don Severino delas Alas Campus, Indang, Cavite). |
| **CLI (Command-Line Interface)** | Local Node.js 22 workstation wrapper (`packages/cli/astewrist.mjs`) supporting `pair`, `run`, and `status` for private build/training job monitoring. |
| **COSC 70** | Software Engineering I undergraduate course under which this SRS and documentation suite are produced. |
| **CvSU** | Cavite State University, whose institutional email domain (`@cvsu.edu.ph`) gates student authentication and cloud access. |
| **DCS** | Department of Computer Studies under CEIT, serving as the target academic department and administrative stakeholder. |
| **Edge Function** | Server-side Deno TypeScript HTTP endpoint hosted on Supabase (`pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`, `pabantay-reviewer-pdf`). |
| **ERD (Entity Relationship Diagram)** | Crow's Foot relational data model depicting `auth.users`, all 10 `pabantay_*` tables, primary/foreign keys, and cardinalities. |
| **GATT (Generic Attribute Profile)** | BLE hierarchical service/characteristic protocol defining Astewrist's 4-byte haptic command (`6e400002-...`), tap notify (`6e400003-...`), and battery (`0x2A19`) characteristics. |
| **Guest Mode** | Unauthenticated local operating mode ("Skip for now") executing entirely in volatile client RAM with zero cloud reads/writes or local storage cross-contamination. |
| **Haptic Escalation** | Progressive alert intensification stepping from Stage 1 (Gentle Pulse) → Stage 2 (Stronger Pulse, `+30s`) → Stage 3 (Continuous Buzz, `+30s`) → Phone Fallback (`+45s`) until acknowledged. |
| **JWT (JSON Web Token)** | Cryptographically signed bearer token issued by Supabase Auth carrying user UID, email, `session_id`, and authentication method (`amr`). |
| **MoSCoW** | Requirements prioritization taxonomy classifying items as **Must**, **Should**, **Could**, or Won't have. |
| **Pabantay Prefix (`pabantay_*`)** | Retained technical namespace prefix across live PostgreSQL tables, RPCs, Edge Functions, Storage bucket, CLI config, and Vercel URL isolating Astewrist from legacy *Pagising* tables in shared Supabase project `ginpooevqszyhvwvnqct`. |
| **Power Nap** | Independent `Overnight` session preset displaying a live midnight-safe wake time with zero pre-wake interruptions and escalating Stage 1→2→3 wake alerts at target end. |
| **PWA (Progressive Web App)** | Installable web application exported via Expo Web with an offline service worker (`scripts/offline.mjs`) and adaptive theme-color metadata. |
| **RA 10173** | Republic Act No. 10173, the *Data Privacy Act of 2012* of the Philippines, enforced by the National Privacy Commission (NPC). |
| **RFC 2119** | IETF standard defining requirement level keywords (`shall`, `should`, `may`) used consistently across Section 4. |
| **RLS (Row-Level Security)** | PostgreSQL 17 kernel-level access control enforcing per-user ownership (`(select auth.uid())`) and restrictive `@cvsu.edu.ph` domain rules on every row. |
| **Safety Net** | Automated reliability watchdog (`evaluateSafetyNet` + `pabantay-heartbeat-sweep`) alerting on BLE disconnects (`>=20s`), low battery (`<20%`), and lost CLI heartbeats (`>45s`). |
| **Signed / Watermarked PDF Delivery** | Server-only private lecture PDF access (`pabantay-reviewer-pdf`) combining verified approval checks, `60s` TTL / `Cache-Control: no-store` inline delivery, per-page `${email} · ${accessedAt}` watermarking, and `pabantay_pdf_links` logging. |
| **Spaced Review** | Adaptive flashcard/quiz scheduling algorithm updating per-card `tries`, `right`, `due`, `interval`, and `level` to surface missed and due items at optimal intervals. |
| **SRS** | Software Requirements Specification — this formal contractual specification document (`COSC70-SRS-05`). |
| **UML (Unified Modeling Language)** | Standardized software engineering visual notation used in Section 5 for Use Case and Swimlane Activity Diagrams. |
| **WSS (WebSocket Secure)** | TLS-encrypted full-duplex transport carrying Supabase Realtime Postgres Changes and `pabantay:user:<uid>` CLI job broadcasts. |
| **Zod** | TypeScript-first runtime schema validation library enforcing domain bounds and enums in `packages/core/src/schemas/domain.ts`. |

### Appendix C: References

- Bradner, S. (1997). *Key words for use in RFCs to indicate requirement levels* (RFC 2119). Internet Engineering Task Force (IETF). https://datatracker.ietf.org/doc/html/rfc2119
- Congress of the Philippines. (2012). *Republic Act No. 10173: An Act protecting individual personal information in information and communications systems in the government and the private sector, creating for this purpose a National Privacy Commission, and for other purposes (Data Privacy Act of 2012)*. Official Gazette of the Republic of the Philippines. https://privacy.gov.ph/data-privacy-act/
- Expo. (2026). *Expo SDK 58 & Expo Router documentation*. Expo Inc. https://docs.expo.dev/
- IEEE Computer Society. (1998). *IEEE recommended practice for software requirements specifications* (IEEE Std 830-1998). Institute of Electrical and Electronics Engineers. https://doi.org/10.1109/IEEESTD.1998.88286
- International Organization for Standardization, International Electrotechnical Commission, & Institute of Electrical and Electronics Engineers. (2018). *Systems and software engineering — Life cycle processes — Requirements engineering* (ISO/IEC/IEEE 29148:2018). https://www.iso.org/standard/72089.html
- Meta Platforms, Inc. (2026). *React 19 & React Native 0.88 documentation*. https://reactnative.dev/docs/getting-started
- PostgreSQL Global Development Group. (2025). *PostgreSQL 17 documentation: Row security policies and constraints*. https://www.postgresql.org/docs/17/ddl-rowsecurity.html
- Supabase Inc. (2026). *Supabase documentation: Authentication, Row Level Security, Realtime Broadcast, Storage, and Edge Functions*. https://supabase.com/docs
- Team Astewrist. (2026). *Astewrist internal engineering documentation: PROJECT_SPEC.md, ARCHITECTURE.md, INFRA_AND_DEPLOY.md, cross-device-sync-proposal.md, and packages/cli/README.md* [Git repository]. https://github.com/Gianeuz/Astewrist
- Vitest Contributors. (2026). *Vitest 5.1 documentation*. https://vitest.dev/
- World Wide Web Consortium (W3C). (2016). *Vibration API (Second Edition)*. https://www.w3.org/TR/vibration/
- World Wide Web Consortium (W3C). (2021). *Web Audio API (W3C Recommendation)*. https://www.w3.org/TR/webaudio/
- World Wide Web Consortium (W3C). (2023). *Web Content Accessibility Guidelines (WCAG) 2.1*. https://www.w3.org/TR/WCAG21/
- World Wide Web Consortium (W3C) Web Bluetooth Community Group. (2025). *Web Bluetooth draft community group report*. https://webbluetoothcg.github.io/web-bluetooth/
- Zod Contributors. (2026). *Zod: TypeScript-first schema validation with static type inference*. https://zod.dev/
