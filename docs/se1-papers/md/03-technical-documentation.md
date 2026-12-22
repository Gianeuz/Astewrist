# SOFTWARE ENGINEERING I PROJECT TECHNICAL DOCUMENTATION

**Republic of the Philippines**  
**CAVITE STATE UNIVERSITY**  
**College of Engineering and Information Technology (CEIT)**  
Don Severino delas Alas Campus, Indang, Cavite  
*Department of Computer Studies (DCS)*

---

> **Proposed System:** **Astewrist** (*"Focus on what matters."*) — A Web- and Mobile-Based Focus, Multi-Channel Haptic Alert, Build Monitoring, and Academic Review Companion System for BSCS Students of Cavite State University  
> **Document Code:** `COSC70-TD-03` | **Course:** COSC 70: Software Engineering I | **Section:** BSCS 3 - 1 | **Instructor:** Prof. Coleen Creus

---

## 1. Date Submitted

**October 05, 2026**

---

## 2. Project Manager

- **[Project Manager — Surname, FirstName M.I.]** — *Project Manager* (Project planning, schedule tracking, risk governance, stakeholder communication, and milestone integration)

---

## 3. Members

| Item | Name | Role | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **3.1** | `[System Analyst — Surname, FirstName M.I.]` | System Analyst | SWOT & root-cause analysis, requirements elicitation, SRS modeling (DFD, Use Case, ERD, UML Activity), and traceability |
| **3.2** | `[Developer 1 — Surname, FirstName M.I.]` | Developer 1 (Frontend / Mobile & Study Tools) | Expo mobile/web UI, focus session flows, academic reviewer library, lesson games, custom exam builder, and accessibility |
| **3.3** | `[Developer 2 — Surname, FirstName M.I.]` | Developer 2 (Backend / Supabase / CLI / BLE) | `@astewrist/core` state machines, `@astewrist/ble` transport & Web Bluetooth, Supabase PostgreSQL/RLS/Edge Functions, and Node 22 CLI |
| **3.4** | `[Tester / Documenter — Surname, FirstName M.I.]` | Tester / Documenter | Automated Vitest verification, browser/mobile UX audits, technical documentation, user guides, and submission quality assurance |

---

## 4. Contact Person

| Item | Field | Details |
| :--- | :--- | :--- |
| **4.1** | **Name of Contact Person** | `[Name of DCS Chairperson / Faculty Contact]` |
| **4.2** | **Position or Designation** | Chairperson / Faculty Adviser, Department of Computer Studies (CEIT) |
| **4.3** | **Landline No.** | `[TBD — (046) XXX-XXXX]` |
| **4.4** | **Mobile No.** | `[TBD — +63 9XX XXX XXXX]` |
| **4.5** | **Email Address** | `[TBD — dcs@cvsu.edu.ph]` |

---

## 5. The Company

| Item | Field | Details |
| :--- | :--- | :--- |
| **5.1** | **Company Name** | Cavite State University — College of Engineering and Information Technology (CEIT), Department of Computer Studies (DCS) |
| **5.2** | **Company Address** | Don Severino delas Alas Campus, Indang, Cavite 4122, Philippines |
| **5.3** | **Major Products/Services** | Undergraduate instruction in BS Computer Science (BSCS) and allied computing programs, laboratory-based software engineering training, academic advising, and capstone/thesis research supervision. |
| **5.4** | **Minor Products/Services** | Curricular review support, student organization mentorship (Computer Science Student Organization — CSSO), academic seminars, and curated digital lecture material distribution. |

---

## 6. Nature of the Proposed System

**Astewrist** (*"Focus on what matters."*) is a software-first, web- and mobile-based digital seatmate engineered specifically for Bachelor of Science in Computer Science (BSCS) students of the Department of Computer Studies (DCS), Cavite State University — CEIT. It unifies three core pillars into one cross-platform application: **(1) Smart Session & Job Alerts** featuring four specialized session modes and escalating multi-channel haptic/audio cues; **(2) Academic Reviewer** organizing seven third-year second-semester BSCS subjects into structured checkpoints, flashcards, active recall, lesson games, and a custom exam builder; and **(3) Safety Net**, a reliability monitor tracking laptop build heartbeats, device battery levels, and alert delivery status.

To remove the hardware cost barrier during Software Engineering I, Astewrist is delivered software-first using everyday student hardware — smartphone vibration, Bluetooth/wired earbud chimes, browser Web Bluetooth pairing, and a software `SimulatedBleTransport` — while preserving a clean 4-byte Bluetooth Low Energy (BLE) GATT protocol (`ASTEWRIST_BLE_GATT`) for an optional Phase 4 physical ESP32/nRF52 haptic wristband.

### 6.1 Interrelationship of the Proposed System with Other Systems in the Organization

Astewrist operates as an integrative companion layer that bridges Cavite State University's academic identity and lecture governance workflows with students' personal computing devices and managed cloud infrastructure. Figure 1 illustrates the system boundary and bidirectional integration flows between the proposed Astewrist system (highlighted in Royal Blue `#2857DB`) and five surrounding institutional and student systems.

![Figure 1. Interrelationship of Astewrist with Other University and Student Systems](../diagrams/03-system-interrelationship.png)

*Figure 1. Interrelationship of Astewrist (highlighted in Royal Blue `#2857DB`) with five university, student workstation, peripheral, and cloud infrastructure systems.*

1. **CvSU Institutional Email System (`@cvsu.edu.ph`):** Serves as the authoritative identity boundary for student accounts. Shared eligibility rules (`supabase/functions/_shared/cvsu.ts`) enforce `@cvsu.edu.ph` domain validation during registration and signup confirmation, while password recovery dispatches verified links back to the `/login` web recovery callback. Students without an active session may still enter an ephemeral Guest Mode for temporary local practice without writing to cloud tables.
2. **DCS Coursework & Lecture Materials Repository:** Connects Astewrist's Academic Reviewer to seven BSCS third-year second-semester subjects (`COSC 90`, `COSC 95`, `COSC 106`, `DCIT 60`, `GNED 09`, `ITEC 85`, and `MATH 4`) encompassing 56 lessons, 459 guided checkpoints, 515 flashcard/quiz prompts, and 61 private lecture PDFs (941 pages stored as 62 objects inside the private `pabantay_reviewer` bucket). Verified students check access status and submit a one-time library request tied to the selected filename through student-facing RPCs (`pabantay_pdf_status`, `pabantay_request_pdf`); authorized DCS administrators review pending requests via `pabantay_admin_dashboard` and approve, deny, revoke, or reconsider access via `pabantay_pdf_decide`. Once approved, the server-side `pabantay-reviewer-pdf` Edge Function generates single-use, 60-second signed links and records issuance metadata in `pabantay_pdf_links`.
3. **Student Development Workstations (Node 22 CLI Wrapper):** Links student laptops running Windows (PowerShell/CMD), macOS (`zsh`), or Linux (`bash`) directly to Astewrist via a zero-dependency Node.js `v22+` ESM CLI (`packages/cli/astewrist.mjs`). Students pair a laptop using a fresh 6-digit one-time code from Settings (`pabantay-cli-pair`), exchanged for a SHA-256-hashed `pbt_...` token saved locally with `0600` POSIX permissions (`~/.pabantay/config.json`). Wrapping long-running builds, tests, or machine-learning scripts (`astewrist run <executable>`) launches the child process directly without a shell and transmits only privacy-safe telemetry (hostname, executable name, job ID, 15-second heartbeats, and terminal exit code — never command arguments or terminal output) to `pabantay-job-events`.
4. **Personal Audio, Haptic & Optional BLE Hardware:** Dispatches escalating session, wake-up, and crash alerts through `@astewrist/core`'s single-source `resolveEffectiveAlertOutput()` engine across four output channels: smartphone vibration (`expo-haptics` / Web Vibration API), synthesized rhythmic **Earbuds Chime** cues (Web Audio API / native `expo-audio` with audio ducking in Bluetooth earbuds across three tone styles: Soft Chime, Clear Ping, Deep Pulse), synchronized **Phone + Earbuds**, and **BLE Wristband** (Web Bluetooth API and `SimulatedBleTransport` in SE I, with optional Phase 4 physical ESP32/nRF52 wearable support).
5. **Cloud Hosting & Managed Database (Vercel Edge + Supabase Cloud):** Delivers the compiled Progressive Web App (PWA) globally through Vercel Edge CDN (`https://pabantay.vercel.app`) with an allowlisted offline app-shell Service Worker (`sw.js`), backed by Supabase Cloud (project ref `ginpooevqszyhvwvnqct`) providing Managed PostgreSQL 17 with strict Row Level Security (`(select auth.uid())`), Supabase Auth, four Deno TypeScript Edge Functions, Realtime database publications and user-scoped broadcast channels (`pabantay:user:<uid>`), and private object storage.

> **Namespace Isolation Note:** While the official system brand is **Astewrist** (*"Focus on what matters."*), all live PostgreSQL tables (`pabantay_*`), Edge Functions (`pabantay-*`), private Storage bucket (`pabantay_reviewer`), and deployment domain (`pabantay.vercel.app`) intentionally preserve the `pabantay` prefix to enforce strict schema isolation inside the shared Supabase project (`ginpooevqszyhvwvnqct`) without modifying legacy Pagising tables.

---

### 6.2 Department or Section Utilizing the Proposed System

The primary utilizing unit of Astewrist is the **Department of Computer Studies (DCS) — BSCS Program (Faculty/Admin Reviewer and BSCS Students)** under the **College of Engineering and Information Technology (CEIT)** at Cavite State University — Don Severino delas Alas Campus, Indang, Cavite. Figure 2 presents the university and college organizational hierarchy with the utilizing department and its active user groups shaded in Royal Blue.

![Figure 2. Organizational Chart of Cavite State University — CEIT Highlighting the Utilizing Department](../diagrams/04-org-chart-shaded.png)

*Figure 2. Organizational chart of Cavite State University — CEIT with the Department of Computer Studies (DCS) and its utilizing sub-units shaded in Royal Blue.*

| Utilizing Sub-Unit | Role in Astewrist | Core System Interactions |
| :--- | :--- | :--- |
| **BSCS Students (3rd Year & Capstone Cohorts)** | Primary End-Users (`@cvsu.edu.ph` Verified Accounts & Temporary Guests) | Configure and execute Deep Work, Quiz/Exam, Overnight (Power Nap / Stay Awake), and Build sessions; receive and confirm multi-channel haptic/earbud alerts; pair development laptops via Node 22 CLI for build/crash telemetry; review 7 BSCS 3-2 subjects via checkpoints, flashcards, 6 lesson games, Boss Battle, full-text search, and custom exams; request and open approved private lecture PDFs; track focus goals and study deadlines in Daily Insight and Activity Log. |
| **BSCS Program Coordinator & Admin Reviewer** | Department Governance & Access Administrator (`pabantay_admin`) | Authenticate through an isolated, memory-only admin session (`/admin`) backed by pinned server-managed `pabantay_admin` metadata; view searchable student account status and verification metrics (`pabantay_admin_dashboard`); inspect individual synced timelines (up to 50 recent records via `pabantay_admin_account`) and 5 recent PDF links per student; manually approve, deny, revoke, or reconsider per-student access to private DCS lecture PDFs (`pabantay_pdf_decide`). |
| **COSC 70 Faculty Adviser** | Software Engineering I Academic Oversight | Evaluate SE I engineering deliverables, verify architectural alignment with DCS laboratory and academic integrity policies, and supervise capstone quality assurance milestones. |

---

### 6.3 Implementation of the Proposed System

**Mode of System Automation:**

- **`☑ a. Partially automated`**
- **`☐ b. Fully automated`**

**Justification for Partial Automation:** Astewrist is architected as a **partially automated** system combining **19 automated computational processes** with **4 intentional human-in-the-loop governance and safety controls** across six functional modules (23 sub-modules total). Core real-time operations — including session scheduling, midnight-safe wake timers, single-source alert channel routing (`resolveEffectiveAlertOutput`), Stage 1→2→3 alert escalation, 4-byte BLE GATT payload encoding, 15-second CLI heartbeats, 45-second disconnect/crash detection, full-text library search indexing, spaced-review scheduling, automated grading of objective quizzes/games/exams, cloud Realtime synchronization, and 60-second signed PDF URL issuance — execute automatically without manual intervention.

Conversely, four safety-critical and academic-integrity decisions intentionally retain human control: **(1) Manual Tap / UI Alert Confirmation** so students must actively acknowledge wake-ups, breaks, or build crashes (`"I'm awake"`, `"Break taken"`, `"Checking error"`) rather than letting missed alarms auto-dismiss; **(2) Self-Graded Written Rubrics & Reflections** for open-ended written items in Custom Exams and lesson checkpoints where conceptual depth requires human judgment; **(3) Manual Host Revocation** allowing students to authorize pairing codes and explicitly revoke paired laptop CLI hosts; and **(4) Per-Student PDF Approval / Denial / Revocation** ensuring a DCS administrator verifies institutional entitlement before granting access to private department lecture PDFs.

![Figure 3. Color-Coded Module and Sub-Module Hierarchy of Astewrist](../diagrams/05-module-architecture.png)

*Figure 3. Color-coded architecture of Astewrist's 6 functional modules and 23 sub-modules showing automated processes `[Auto]` (19) and human-in-the-loop controls `[Human-in-Loop]` (4).*

#### Detailed Discussion of Modules, Sub-Modules, and Operational Usage

##### Module 1: Auth & Access Control *(Navy `#102653` — 4 Automated, 0 Human-in-Loop)*
- **1.1 Verified `@cvsu.edu.ph` Login & Signup `[Auto]`:** Validates institutional email domains via shared rules (`supabase/functions/_shared/cvsu.ts`), requires email confirmation via Supabase Auth, and routes verified students into the cloud-synced workspace while blocking unauthorized third-party accounts from student tables via restrictive PostgreSQL RLS policies.
- **1.2 Guest Ephemeral Mode `[Auto]`:** Allows first-time visitors to select *"Skip for now"* on `/welcome` and immediately explore focus sessions, study decks, games, and custom exams using temporary in-memory storage that automatically clears before account attachment or sign-out.
- **1.3 Password Recovery `[Auto]`:** Sends verified password-reset links to `@cvsu.edu.ph` inboxes and completes credential updates through an isolated memory-only recovery session at the `/login` callback fragment.
- **1.4 Per-User Local Storage Isolation `[Auto]`:** Scopes AsyncStorage study journals, onboarding completion flags, and theme preferences strictly by signed-in user ID so shared devices never leak study progress between accounts.
- *How it is used:* Students launch Astewrist, either authenticate with their CvSU email for cloud sync and PDF requests or enter Guest Mode for immediate zero-friction study, and switch languages (`EN`/`FIL`) or themes (Navy Dark / Light) seamlessly.

##### Module 2: Focus & Haptic Alert Engine *(Royal Blue `#2857DB` — 3 Automated, 1 Human-in-Loop)*
- **2.1 Four Session Modes `[Auto]`:** Provides a 2×2 mode selector in `Start Session` and quick-start cards on Home: **Deep Work** (default 50-minute or 1-tap Quick Focus with 5–90 min presets, configurable breaks, and 9 synthetic ambient soundscapes — Rain, Ocean, Forest, Stream, Campfire, Café, plus brown, pink, and white noise), **Quiz/Exam** (strictly silent countdowns suppressing all audio output even when Earbuds Chime is selected), **Overnight** (split into independent **Power Nap** with midnight-safe wake times and zero pre-wake alerts, and **Stay Awake** with periodic alertness check-ins), and **Build** (linked to CLI/webhook job monitoring). A `SessionReplaceModal` prevents accidental overwrites of running sessions.
- **2.2 Effective Alert Output Router `[Auto]`:** Centralizes routing via `resolveEffectiveAlertOutput()` across four selectable channels — **BLE Wristband**, **Phone Vibration**, **Earbuds Chime** (Soft Chime, Clear Ping, Deep Pulse with volume presets 45%/70%/100% and Bluetooth audio ducking), and **Phone + Earbuds** — honestly surfacing browser vibration capability and visible-tab notices on web.
- **2.3 Stage 1→2→3 Escalation & 6 GATT Patterns `[Auto]`:** Drives progressive escalation (gentle pulse → stronger pulse → continuous buzz) across six distinct haptic patterns (`WELLNESS_NUDGE`, `TIMER_JOB_WAKEUP`, `JOB_CRASH_ERROR`, `FIND_WRISTBAND`, `LOW_BATTERY`, `CONNECTION_LOST`), encoding each command into a 4-byte GATT payload `[patternId, intensityPct, stage, repeat]` synchronized with earbud tone schedules (`buildToneSchedule()`).
- **2.4 Manual Tap / UI Confirmation `[Human-in-Loop]`:** Requires the student to tap the wristband (emitting a GATT tap event on `6e400003-...`) or confirm on screen (`"I'm awake"`, `"Break taken"`, `"Checking error"`), dispatching a zero-intensity stop frame `[patternId, 0, stage, 0]` and marking the alert resolved.
- *How it is used:* Students pick a session mode, configure optional breaks or background noise, and work distraction-free while Astewrist delivers silent or discreet escalating cues until explicitly acknowledged.

##### Module 3: Academic Reviewer & Exam Builder *(Teal `#0F766E` — 4 Automated, 1 Human-in-Loop)*
- **3.1 7 Subjects / 56 Lessons / 459 Guided Checkpoints `[Auto]`:** Organizes third-year second-semester BSCS coursework (`COSC 90`, `COSC 95`, `COSC 106`, `DCIT 60`, `GNED 09`, `ITEC 85`, `MATH 4`) into 56 structured lessons with 459 page-referenced checkpoints and elevated links to 61 private lecture PDFs (941 pages).
- **3.2 Flashcards, Recall & Matching · 6 Games & Boss Battle `[Auto]`:** Delivers 515 active-recall prompts across swipeable flashcards, typed recall with alias matching, pair matching, six arcade puzzles (**Case Sort**, **Word Forge**, **Letter Rescue**, **Concept Hunt**, **Spot the Swap**, **Reason Builder**), **Lesson Quest** (224 sorting examples interleaved with full lesson decks), and **Boss Battle** (health/energy mechanics, unresolved card queuing, 3-star scoring at 50%/75%/100%).
- **3.3 Full-Text Search & Spaced Review Queue `[Auto]`:** Indexes subject codes, lesson titles, terms, aliases, and prompts (`searchStudyLibrary` — e.g., searching `"Big O"` directly surfaces `COSC 90 · Lesson 2 · Time Complexity` with a direct `Practice` CTA while hiding quiz answers), separates honest coverage from mastery accuracy (`lessonProgress`), schedules missed/due card queues, and computes structured post-quiz feedback (`summarizeQuizOutcome`).
- **3.4 Custom Exam Builder `[Auto]`:** Enables students to author, copy, save, and time practice exams across **10 question formats** — including editable SVG bar-chart problems (mean, median, range, sum) and weighted graph problems (shortest path, minimum spanning tree) — plus TXT/TSV/pasted note imports, one-minute-per-question background-safe timers, resumable attempts, and instant missed-item retries.
- **3.5 Self-Graded Written Rubrics & Reflections `[Human-in-Loop]`:** Prompts students to compose written checkpoint reflections or essay answers in custom exams and self-score them against structured criteria before finalizing exam totals.
- *How it is used:* From the center **Reviewer** tab (`Subjects` and `Practice & Tools` segments), students search concepts, run active study sessions alongside an active mini focus timer, drill weak areas, or build custom mock exams ahead of DCS assessments.

##### Module 4: Laptop CLI & Safety Net *(Amber `#D97706` — 3 Automated, 1 Human-in-Loop)*
- **4.1 6-Digit Pairing & SHA-256 `pbt_` Token Exchange `[Auto]`:** Generates a short-lived 6-digit pairing code in Settings → Connect Laptop CLI (`/laptop-cli`) and exchanges it once via `pabantay-cli-pair` for a SHA-256-hashed `pbt_...` bearer token stored locally in `~/.pabantay/config.json` (`0600`).
- **4.2 `astewrist run` 15s Heartbeat & Exit Telemetry `[Auto]`:** Runs any student build, test, or training command directly (`node packages/cli/astewrist.mjs run <cmd>`) without shell interpolation, streaming `started`, 15-second `heartbeat`, `finishing`, `completed`, and `crashed` events to `pabantay-job-events` and broadcasting live to `pabantay:user:<uid>` without exposing CLI arguments or console output.
- **4.3 45s Heartbeat-Lost & Low-Battery Watchdog `[Auto]`:** Evaluates run and device reliability via `@astewrist/core`'s safety-net state machine and the `pabantay-heartbeat-sweep` Edge Function, triggering `CONNECTION_LOST` when a running job misses heartbeats for `>45` seconds or `LOW_BATTERY` when band/laptop battery drops below `20%` (automatically suppressing wristband-disconnect alerts when a student uses no-wristband Phone/Earbuds mode).
- **4.4 Manual Host Revocation `[Human-in-Loop]`:** Lets students review paired workstations on `/laptop-cli` and manually revoke compromised or retired laptop tokens immediately.
- *How it is used:* A student kicks off a long compilation or ML training run on their laptop with `astewrist run`, steps away or naps, and receives immediate escalating wrist/earbud alerts upon completion, non-zero crash exit, or silent laptop freeze.

##### Module 5: Activity Log & Daily Insight *(Indigo `#4338CA` — 3 Automated, 0 Human-in-Loop)*
- **5.1 Date-Grouped Filterable Activity Log `[Auto]`:** Persists and displays chronological session, CLI job, alert escalation, and device telemetry events grouped under `Today`, `Yesterday`, and `Earlier` with category filters (`All`, `Sessions`, `Jobs`, `Alerts`, `Devices`).
- **5.2 Actionable Notifications Inbox `[Auto]`:** Aggregates active alerts, upcoming study deadlines, due review cards, and alert-level system logs under the header notification bell with an unread indicator badge.
- **5.3 Daily Insight, Focus Goal Ring & Planner `[Auto]`:** Computes daily focus progress rings with inline goal pickers, real missed-review countdown timing (replacing false *"All caught up"* messages), carried-forward study tasks, and time-budgeted `Recommended next` study suggestions (`5m | 10m | 15m | 30m | 60m` buckets via `recommendNextActivity`).
- *How it is used:* Students open Home to check their focus goal ring, review due mistakes directly from `Daily Insight & Tasks`, act on header notifications, and audit past focus or build runs in the Activity Log.

##### Module 6: Admin Governance & PDF Portal *(Green `#15803D` — 2 Automated, 1 Human-in-Loop)*
- **6.1 Pinned-Admin Directory & Account Inspector `[Auto]`:** Authenticates authorized DCS administrators into an isolated, memory-only `/admin` client via server-assigned `pabantay_admin` metadata and pinned-UUID RPC verification (`pabantay_admin_dashboard`, `pabantay_admin_account`), displaying searchable user status, verification flags, and up to 50 recent synced records per student (auto-clearing on window blur, sign-out, or 10-minute idle timeout).
- **6.2 60s Signed PDF Link Issuer & Audit Log `[Auto]`:** Validates verified student JWTs and approved status inside `pabantay-reviewer-pdf` before signing ephemeral 60-second Storage URLs from private bucket `pabantay_reviewer` and writing filename/timestamp records via `pabantay_record_pdf_link` (never storing raw signed URLs).
- **6.3 Per-Student PDF Approval / Denial / Revocation `[Human-in-Loop]`:** Presents pending student PDF requests (with triggering filename and 5 recent link records) to the DCS administrator, who explicitly approves, denies, revokes, or reconsiders library access via `pabantay_pdf_decide`, recording the deciding admin ID and timestamp.
- *How it is used:* Verified students submit a one-time access request from any lecture PDF card; the DCS Admin Reviewer audits the request in `/admin` and grants or revokes access, maintaining institutional control over copyrighted lecture materials.

| Module | Color Code | Sub-Modules (`Auto` / `HITL`) | Primary Users | Backing Data / Service Layer |
| :--- | :--- | :---: | :--- | :--- |
| **M1. Auth & Access Control** | Navy `#102653` | 4 (`4 Auto · 0 HITL`) | Students, Guests, Admin | Supabase Auth, `pabantay_profiles`, AsyncStorage |
| **M2. Focus & Haptic Alert Engine** | Royal Blue `#2857DB` | 4 (`3 Auto · 1 HITL`) | Students, Guests | `@astewrist/core`, `@astewrist/ble`, `pabantay_sessions`, `pabantay_alerts` |
| **M3. Academic Reviewer & Exam Builder** | Teal `#0F766E` | 5 (`4 Auto · 1 HITL`) | Students, Guests | Bundled 7-subject decks, Local Study Journal, `pabantay_reviewer` |
| **M4. Laptop CLI & Safety Net** | Amber `#D97706` | 4 (`3 Auto · 1 HITL`) | Verified Students | `packages/cli`, `pabantay_cli_*`, `pabantay_jobs`, `pabantay_devices` |
| **M5. Activity Log & Daily Insight** | Indigo `#4338CA` | 3 (`3 Auto · 0 HITL`) | Students, Guests | `pabantay_activity_logs`, Local Journal (`model.ts`), Realtime |
| **M6. Admin Governance & PDF Portal** | Green `#15803D` | 3 (`2 Auto · 1 HITL`) | DCS Admin Reviewer | `pabantay_admin_*` RPCs, `pabantay_pdf_access`, `pabantay_pdf_links` |

---

### 6.4 Platform

#### 6.4.1 Operating System

- **Client Web PWA (Primary Distribution):** Cross-platform standards-compliant web browsers — Google Chrome, Microsoft Edge, and Apple Safari — running on **Windows 10/11**, **macOS 13+**, **Linux** (Ubuntu / Fedora / Debian desktop distributions), **Android 10+**, and **iOS 15+** (supporting Add to Home Screen standalone installation).
- **Native Mobile Builds (via Expo):** **Android 10+ (API 29+)** and **iOS 15+** packaged via Expo SDK 58 managed workflow (and Expo Dev Builds for Phase 4 physical BLE hardware integration).
- **Laptop CLI Wrapper (`packages/cli/astewrist.mjs`):** **Windows** (PowerShell / Command Prompt), **macOS** (`zsh`), and **Linux** (`bash`) executing on **Node.js `v22+`** (`v22.22.1` verified).

#### 6.4.2 Usage

- **`☐ 1. Intranet`**
- **`☑ 2. Online`**

**Connectivity & Offline-Shell Note:** Astewrist is deployed as an **Online** cloud-synchronized web and mobile system served over HTTPS from Vercel Edge CDN (`https://pabantay.vercel.app`) and connected to Supabase Cloud (`ginpooevqszyhvwvnqct`). An allowlisted production Service Worker (`scripts/offline.mjs` → `sw.js`) caches the installable PWA app shell and bundled public study decks, flashcards, and lesson games so students can continue reviewing during intermittent campus Wi-Fi drops. However, `@cvsu.edu.ph` authentication, cloud profile/session sync, Laptop CLI pairing and 15-second heartbeat telemetry, Realtime alert broadcasting, admin governance, and 60-second signed private lecture PDF links strictly require active internet connectivity (no signed PDF URLs or authenticated account responses are cached offline).

#### 6.4.3 Software Specifications

1. **Programming Language & Core Frameworks:**
   - **Front-End (Mobile, Web PWA & Shared Domain Packages):** TypeScript `~6.0.3`, React `19.3.0`, React Native `0.88.2`, Expo SDK `~58.1.3`, Expo Router `~58.1.0`, Zustand `^5.1.0`, React Native Reanimated `4.7.1`, React Native SVG `15.16.0`, `@react-native-async-storage/async-storage` `2.2.0`, `@supabase/supabase-js` `^2.120.0`, Zod `^4.6.0`, `expo-audio` `~58.0.12`, `expo-haptics` `~58.0.8`, plus standard Web Audio API, Web Vibration API, Web Bluetooth API, and Service Worker API.
   - **Back-End & Laptop CLI:** PostgreSQL `17` (SQL / PL/pgSQL with Row Level Security across 10 `pabantay_*` tables, guarded security-definer RPCs, and Supabase Realtime), Deno TypeScript Edge Functions (`pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`, `pabantay-reviewer-pdf`), and Node.js `v22.22.1` zero-dependency ESM CLI (`packages/cli/astewrist.mjs`).
2. **Other Software Tools:**
   - **Cloud Hosting & Storage:** Vercel Edge CDN hosting (`https://pabantay.vercel.app`, Node `22.x` build runtime), Supabase Auth, and Supabase Private Storage (`pabantay_reviewer` bucket holding 61 PDFs / 941 pages / 62 objects).
   - **Testing, Version Control & Development Tooling:** Vitest `^5.1.0` (`126` automated tests across `16` test files), Git & GitHub (`https://github.com/Gianeuz/Astewrist`), Visual Studio Code, Google Chrome DevTools (responsive emulation & DOM/animation profiling), Figma (design system & Mobile Prototyping Kit lineage), and PDF viewer / browser document export tools.

| Layer | Technologies & Verified Versions | Role in Astewrist |
| :--- | :--- | :--- |
| **Client UI & Routing** | TypeScript `~6.0.3`, React `19.3.0`, React Native `0.88.2`, Expo SDK `~58.1.3`, Expo Router `~58.1.0` | Cross-platform Web PWA + Android/iOS interface and file-based navigation |
| **State, Motion & Validation** | Zustand `^5.1.0`, Reanimated `4.7.1`, Zod `^4.6.0`, AsyncStorage `2.2.0` | Store orchestration, 60/120Hz animations, domain schemas, local journal |
| **Alert & Hardware APIs** | Web Audio / Vibration / Bluetooth APIs, `expo-audio` `~58.0.12`, `expo-haptics` `~58.0.8` | Multi-channel haptic & earbud audio cues + Web BLE / simulated band transport |
| **Cloud Backend & Edge** | PostgreSQL `17` (RLS + Realtime), `@supabase/supabase-js` `^2.120.0`, 4 Deno Edge Functions | Auth, 10 `pabantay_*` tables, CLI endpoints, 60s private PDF signing |
| **Laptop CLI & QA** | Node.js `v22.22.1` ESM (`packages/cli/astewrist.mjs`), Vitest `^5.1.0` (126 tests), Vercel CDN | Zero-dependency build monitor, automated verification, global PWA hosting |

#### 6.4.4 Hardware Specifications (Minimum Specifications)

| No. | Hardware Component | Minimum Technical Specifications |
| :-: | :--- | :--- |
| **1** | **Workstation (Student / Developer Laptop)** | Dual-core 64-bit CPU (Intel Core i3 / AMD Ryzen 3 or Apple Silicon M-series), 8 GB RAM, 20 GB free SSD storage, 1366×768 display resolution, integrated Wi-Fi (IEEE 802.11ac/ax) and Bluetooth 5.0 adapter. |
| **2** | **Server (Managed Cloud Infrastructure)** | Serverless Edge CDN (Vercel global edge network with Node.js `22.x` build runtime) paired with Managed PostgreSQL 17 cloud instance (Supabase project `ginpooevqszyhvwvnqct`, shared free-tier compute with automatic TLS 1.3 encryption and managed private object storage). |
| **3** | **Printer** | Optional standard inkjet or monochrome laser printer (USB or Wi-Fi, 600 dpi) for printing hard-copy Software Engineering I documentation, custom exam sheets, or study notes. |
| **4** | **Network Infrastructure** | |
| | *a. Bandwidth* | Minimum 5 Mbps symmetric broadband or campus Wi-Fi (10+ Mbps recommended for lecture PDF streaming and low-latency Realtime WebSocket synchronization). |
| | *b. ISP* | Philippine commercial or institutional ISP (e.g., PLDT Fiber, Converge ICT, Globe Telecom, or CvSU Campus Wi-Fi / 4G LTE or 5G mobile cellular data). |
| | *c. Topology, cabling* | Wireless Star Topology (IEEE 802.11ac/ax Wi-Fi) for student smartphones and laptops; Cat5e/Cat6 structured Gigabit Ethernet cabling for campus computer laboratories; encrypted HTTPS (TLS 1.3) and WSS (WebSockets over TLS) transport. |
| | *d. Routers, switches, etc.* | Dual-band Wi-Fi 5/6 Access Points, gigabit managed Layer-2 laboratory switches, and institutional NAT/firewall router permitting outbound TCP port 443. |
| | *e. Others* | Bluetooth 5.0 Low Energy (BLE) short-range radio (2.4 GHz ISM band) for Web Bluetooth / optional wearable pairing; USB-C power delivery / standard charging hardware. |
| **5** | **Others (Peripherals & Companion Devices)** | Smartphone (Android 10+ or iOS 15+) with linear resonant / haptic vibration motor; Bluetooth or wired earbuds/headphones for discreet rhythmic Earbuds Chime cues. **Optional / Phase 4 Future Hardware:** ESP32 / nRF52 BLE 5.0 Haptic Wristband implementing the `ASTEWRIST_BLE_GATT` 4-byte protocol (Service UUID `6e400001-b5a3-f393-e0a9-e50e24dcca9e`; fully simulated in software during SE I). |

---

## Sign-Off & Submission Endorsement

| Prepared by | Reviewed by |
| :---: | :---: |
| <br><br>____________________________________<br>**`[Project Manager — Surname, FirstName M.I.]`**<br>*Project Manager, Team Astewrist (BSCS 3-1)*<br>Date: October 05, 2026 | <br><br>____________________________________<br>**`[System Analyst — Surname, FirstName M.I.]`**<br>*System Analyst, Team Astewrist (BSCS 3-1)*<br>Date: October 05, 2026 |

| Noted by | Submitted to |
| :---: | :---: |
| <br><br>____________________________________<br>**`[Name of DCS Chairperson / Faculty Contact]`**<br>*Chairperson / Faculty Adviser, DCS — CEIT*<br>Date: ___________________ | <br><br>____________________________________<br>**Prof. Coleen Creus**<br>*Instructor, COSC 70: Software Engineering I*<br>Date: ___________________ |
