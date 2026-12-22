# Project Plan — Astewrist

**Course:** COSC 70: Software Engineering I  
**Section:** BSCS 3 - 1  
**Document Identifier:** COSC70-SPMP-04  
**Document Revision No.:** 1.1  
**Date of Issue:** October 19, 2026  
**Project Name:** Astewrist — *"Focus on what matters."*  
**Full Academic Title:** *Astewrist: A Web- and Mobile-Based Focus, Multi-Channel Haptic Alert, Build Monitoring, and Academic Review Companion System for BSCS Students of Cavite State University*  
**Issuing Organization:** Team Astewrist (BSCS 3-1) — College of Engineering and Information Technology, Cavite State University  
**Academic Term:** 1st Semester, A.Y. 2026–2027 (August 24, 2026 – December 22, 2026)  
**Instructor:** Prof. Coleen Creus  

### Project Team Members

| Role | Member Name | Primary Responsibility |
| :--- | :--- | :--- |
| **Project Manager (PM)** | [Project Manager — Surname, FirstName M.I.] | Project planning, schedule tracking, risk governance, stakeholder communication, and milestone integration |
| **System Analyst (SA)** | [System Analyst — Surname, FirstName M.I.] | SWOT & root-cause analysis, requirements elicitation, SRS modeling (DFD, Use Case, ERD, UML Activity), and traceability |
| **Developer 1 (Frontend / Mobile & Study Tools)** | [Developer 1 — Surname, FirstName M.I.] | Expo mobile/web UI, focus session flows, academic reviewer library, lesson games, custom exam builder, and accessibility |
| **Developer 2 (Backend / Supabase / CLI / BLE)** | [Developer 2 — Surname, FirstName M.I.] | `@astewrist/core` state machines, `@astewrist/ble` transport & Web Bluetooth, Supabase PostgreSQL/RLS/Edge Functions, and Node 22 CLI |
| **Tester / Documenter (QA / Doc)** | [Tester / Documenter — Surname, FirstName M.I.] | Automated Vitest verification, browser/mobile UX audits, technical documentation, user guides, and submission quality assurance |

---

## Sign-off / Approval Page

This Software Project Management Plan (SPMP) has been prepared, internally verified, and submitted for academic review and milestone authorization under **COSC 70: Software Engineering I** at Cavite State University — College of Engineering and Information Technology (CEIT).

### Prepared By — Team Astewrist (BSCS 3-1)
- **[Project Manager — Surname, FirstName M.I.]** — Project Manager, Team Astewrist (BSCS 3-1) — Date: _______________
- **[System Analyst — Surname, FirstName M.I.]** — System Analyst, Team Astewrist (BSCS 3-1) — Date: _______________
- **[Developer 1 — Surname, FirstName M.I.]** — Developer 1 (Frontend / Mobile & Study Tools), Team Astewrist (BSCS 3-1) — Date: _______________
- **[Developer 2 — Surname, FirstName M.I.]** — Developer 2 (Backend / Supabase / CLI / BLE), Team Astewrist (BSCS 3-1) — Date: _______________

### Reviewed By
- **[Tester / Documenter — Surname, FirstName M.I.]** — Tester / Documenter, Team Astewrist (BSCS 3-1) — Date: _______________

### Noted and Approved By
- **Prof. Coleen Creus** — Course Instructor, COSC 70: Software Engineering I, Department of Computer Studies (CEIT), Cavite State University — Date: _______________

---

## Table of Contents

- Document Change Control
- Disclaimer
- Abstract
- **1. The Problem Domain**
  - 1.1 Statement of the Problem
  - 1.2 Background and Rationale
  - 1.3 Objectives
  - 1.4 Significance and Scope of the Project
- **2. Project Organization**
  - 2.1 External Interfaces
  - 2.2 Internal Structure
  - 2.3 Roles and Responsibilities
  - 2.4 Deliverables
- **3. Review of Existing Alternatives**
  - 3.1 Current Student Coping Practices and Existing Tools
  - 3.2 Comparative Feature and Limitation Matrix
  - 3.3 Synthesis and Best-Practice Adoption
- **4. Approach to be Taken in This Subject**
  - 4.1 Theoretical Framework and Development Methods
  - 4.2 Rationale for the Selected Framework and Methods
  - 4.3 Technologies Considered and Selected
- **5. System Design**
  - 5.1 Requirements
  - 5.2 Resources
  - 5.3 System Overview
- **6. Project Timeline**
  - 6.1 Gantt Chart
  - 6.2 Work Breakdown Structure
- **7. Budget Allocation**
  - 7.1 Estimated Costs
  - 7.2 Total Projected Budget
- **References**

---

## Document Change Control

This Document Change Control log records all formally baselined revisions of the **Astewrist Project Plan (`COSC70-SPMP-04`)**. Proposed modifications to project scope, schedule milestones, architecture baselines, or budget allocations must be logged in the project Git repository (`https://github.com/Gianeuz/Astewrist`), reviewed by the System Analyst and Tester/Documenter, authorized by the Project Manager, and submitted for instructor concurrence.

| Revision Number | Date of Issue | Author(s) | Brief Description of Change |
| :---: | :---: | :--- | :--- |
| **1.0** | September 28, 2026 | Project Manager & System Analyst | Initial Project Plan draft covering Problem Domain, Organization, Alternatives, System Design, Timeline, and PHP Budget. |
| **1.1** | October 19, 2026 | Team Astewrist (BSCS 3-1) | Final SE I Project Plan aligned with software-first alert channels, live prototype wireframes, 18-week Gantt/WBS, and 10% contingency budget. |

**Controlled Distribution:** Prof. Coleen Creus (COSC 70 Instructor), Department of Computer Studies (DCS) Faculty Contact, and Team Astewrist (BSCS 3-1) repository archive.

---

## Disclaimer

This Project Plan has been prepared solely for academic purposes in partial fulfillment of the course requirements for **COSC 70: Software Engineering I** under the Bachelor of Science in Computer Science (BSCS) program, Department of Computer Studies (DCS), College of Engineering and Information Technology (CEIT), Cavite State University — Don Severino delas Alas Campus, Indang, Cavite 4122, Philippines.

Team Astewrist (BSCS 3-1) affirms that this document and the accompanying software system represent original student work developed in accordance with university academic integrity policies. All third-party frameworks, standards, and scholarly sources referenced herein are duly cited in the References section and remain the intellectual property of their respective owners.

No part of this document or its associated private instructional materials (including restricted university lecture PDFs) may be reproduced, redistributed, or used for commercial purposes without prior written consent from the authors and the Department of Computer Studies, Cavite State University — CEIT. All user authentication, student verification, and private document audit mechanisms described in this plan are designed in alignment with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).

---

## Abstract

Undergraduate Computer Science students routinely juggle intense programming laboratory sessions, long-running compilation or machine learning tasks, timed silent examinations, and dense multi-subject theoretical coursework across disconnected productivity tools. This fragmented workflow creates severe context switching, disruptive audible alarms inside quiet classrooms and laboratories, unnoticed overnight build crashes, unindexed lecture PDFs, misleading study progress indicators, and hardware cost barriers associated with proprietary smartwatches.

To address these operational gaps, Team Astewrist (BSCS 3-1) presents **Astewrist** (*"Focus on what matters."*), a web- and mobile-based focus, multi-channel haptic alert, build monitoring, and academic review companion system tailored for Bachelor of Science in Computer Science (BSCS) students of the Department of Computer Studies (DCS), College of Engineering and Information Technology (CEIT), Cavite State University — Don Severino delas Alas Campus, Indang, Cavite. The system unifies four configurable focus modes (`Deep Work`, strictly silent `Quiz/Exam`, `Overnight` Power Nap and Stay Awake, and `Build`), hardware-free multi-channel alerting (`Phone Vibration`, `Earbuds Chime`, `Phone + Earbuds`, `Web Bluetooth`, and a `Simulated BLE Wristband` for software-first verification), a zero-dependency Node.js 22 workstation CLI wrapper (`astewrist run`) with 15-second heartbeat supervision, and an integrated 7-subject third-year academic reviewer spanning 56 lesson groups, 459 guided checkpoints, 515 flashcard/quiz prompts, 6 lesson games, a 10-format custom exam builder, and an admin-gated private repository of 61 lecture PDFs (941 pages).

The system is developed over an 18-week semester (August 24 – December 22, 2026) using an Agile-Iterative Software Development Life Cycle anchored by deterministic Finite State Machine (FSM) engineering in TypeScript 6.0, Expo SDK 58 / React 19.3, isolated Supabase PostgreSQL 17 Row Level Security (`pabantay_*` schema), and Vercel edge delivery. Project quality and effectiveness are assessed through a four-pillar evaluation scheme: (1) automated Vitest unit and state-machine verification (`126` tests across `16` test suites) plus workspace-wide TypeScript strict typechecking; (2) headless Chromium (`390×844`) mobile-web UX and motion smoothness auditing confirming `0` non-timer DOM mutations and reduced-motion compliance; (3) structured peer usability testing among CvSU classmates via a 54-question, 11-section Google Form covering setup, focus flows, alerting, reviewer tools, custom exams, and defect reporting; and (4) COSC 70 faculty milestone rubric inspection.

**Keywords:** Software Project Management Plan, Focus Companion, Multi-Channel Haptic Alerts, Finite State Machines, Active Recall Reviewer, Build Heartbeat CLI, Row Level Security, Cavite State University.

---

## 1. The Problem Domain

### 1.1 Statement of the Problem

Third-year Bachelor of Science in Computer Science (BSCS) students at Cavite State University — CEIT operate within an academically demanding hybrid environment combining quiet classroom lectures, timed laboratory examinations, late-night software builds, and multi-subject exam preparation. Despite abundant consumer apps, no unified, hardware-free student platform resolves the interconnected workflow failures documented during initial stakeholder analysis (Problem Codes `A`–`H`):

1. **Fragmented Study, Focus, and Build Workflow (`Problem A`) & Context Switching (`Problem B`):** Students simultaneously coordinate separate Pomodoro timers, chat threads for PDFs, flashcard apps, and terminal sessions. Jumping between unrelated tools increases cognitive load and exposes students to distracting social notifications during deep coding or exam review.
2. **Unnoticed Builds and Overnight Crashes (`Problem C`):** Compilation pipelines, dataset preprocessing, and deep-learning training loops frequently fail, stall, or exhaust memory (OOM) while students step away or rest. Without lightweight heartbeat supervision, stalled terminal jobs waste hours of constrained academic deadlines.
3. **Disruptive Alarms in Silent Laboratories and Exams (`Problem D`):** Standard smartphone alarms and notification chimes violate silence etiquette in computer laboratories, shared study rooms, and timed exams, forcing students to mute alerts entirely and risk missing submission cutoffs.
4. **Scattered Lecture PDFs and Weak Active Recall (`Problem E`):** Course handouts are dispersed across unindexed drives and messaging platforms, promoting passive rereading rather than structured spaced repetition, typed recall, or concept search.
5. **Misleading Study Mastery Assessment (`Problem F`):** Many quiz tools equate mere question exposure or raw completion percentages with mastery, hiding unmastered mistakes or displaying premature "All caught up" messages during spaced-review wait windows.
6. **Cost Barrier of Commercial Haptic Wearables (`Problem G`):** Commercial smartwatches capable of discreet wrist vibrations cost several thousand pesos, placing tactile alerting out of reach for many state-university students.
7. **Fatigue and Unreliable Overnight Naps (`Problem H`):** During overnight capstone or laboratory sprints, generic alarms either interrupt brief power naps prematurely with redundant check-ins or fail to escalate when fatigued students miss an initial buzz.

### 1.2 Background and Rationale

Within the Department of Computer Studies (DCS) at Cavite State University — CEIT, third-year second-semester BSCS students concurrently manage seven distinct academic courses (`COSC 90: Design and Analysis of Algorithms`, `COSC 95: Programming Languages and Compilers`, `COSC 106: Game Development`, `DCIT 60: Methods of Research`, `GNED 09: Buhay at mga Akda ni Rizal`, `ITEC 85: Information Security`, and `MATH 4: Statistics`), encompassing **56 lesson groups** and **61 lecture PDFs totaling 941 pages**. Alongside heavy conceptual exam loads, students routinely execute long-running scripts and local builds on personal laptops with constrained battery life and unstable campus or residential internet connections.

Manual coping strategies—such as setting multiple phone timers, keeping terminal tabs open overnight, searching folders manually for specific algorithm terms (e.g., *"Big O"*), or printing dense PDF bundles—do not scale under concurrent examination and laboratory deadlines. Furthermore, faculty lecture slides require controlled distribution restricted to verified university students rather than unrestricted public hosting.

**Astewrist** responds directly to this institutional gap through a **software-first architecture**: students immediately gain escalating multi-channel alerts on hardware they already own (smartphone vibration and Bluetooth earbuds with synthesized audio cues), silent exam-safe protection, automated laptop CLI build monitoring, and a single verified academic reviewer—while keeping the door open for an optional low-cost ESP32/nRF52 BLE haptic wristband in Phase 4 without blocking SE I adoption.

### 1.3 Objectives

#### General Objective
To design, plan, implement, verify, and deploy **Astewrist**, an integrated web- and mobile-based focus timer, multi-channel haptic alert, CLI build watchdog, and verified 7-subject academic review companion system that improves study discipline, silent-environment reliability, and honest mastery tracking for BSCS students of Cavite State University.

#### Specific Objectives
1. **Unified Multi-Mode Focus & Silent-Safe Escalation:** Implement four core session modes (`Deep Work`, strictly silent `Quiz/Exam`, `Overnight` with independent `Power nap` and `Stay awake` presets, and `Build`) governed by deterministic state machines featuring Stage 1→2→3 progressive alerts and explicit confirmation.
2. **Software-First Multi-Channel Alert Output:** Deliver six distinct haptic/alert rhythms (`WELLNESS_NUDGE`, `TIMER_JOB_WAKEUP`, `JOB_CRASH_ERROR`, `FIND_WRISTBAND`, `LOW_BATTERY`, `CONNECTION_LOST`) across `Phone Vibration`, `Earbuds Chime` (3 synthesized tone styles, 24 native WAV cues, background audio ducking), `Phone + Earbuds`, `Web Bluetooth`, and a `Simulated BLE Wristband` through a unified `resolveEffectiveAlertOutput()` router.
3. **Privacy-Preserving Laptop CLI & Safety Net Supervision:** Build a zero-dependency Node.js 22 workstation CLI (`astewrist pair`, `run`, `status`) that transmits 15-second job heartbeats and exit statuses—never uploading CLI arguments, environment variables, or terminal stdout—paired with a cloud Safety Net flagging stale `>45s` heartbeats, `<20%` low battery, and dropped connections.
4. **Integrated 7-Subject Academic Reviewer, Games & Exam Builder:** Provide indexed full-text concept search (with zero answer leakage), 56 lesson groups, 459 guided checkpoints, 515 flashcard/quiz prompts, 6 interactive lesson games (plus `Lesson Quest` and `Boss Battle`), a 10-format Custom Exam Builder with visual chart/graph problems, and honest mastery/missed-review timing feedback.
5. **Zero-Trust CvSU Authentication & Admin-Gated PDF Governance:** Enforce verified `@cvsu.edu.ph` student registration, guest-mode local isolation, Row Level Security across 10 isolated `pabantay_*` PostgreSQL tables, and a pinned administrator portal (`/admin`) issuing 60-second server-signed links with issuance audit logs for the 61 private lecture PDFs.
6. **Accessible Bilingual UX & Multi-Layer Quality Verification:** Deliver a responsive Light and Midnight Navy Dark PWA with English/Filipino runtime switching, verified via `126` automated Vitest tests, strict TypeScript typechecking, headless Chromium UX auditing (`0` non-timer DOM mutations), and a 54-question peer usability evaluation.

### 1.4 Significance and Scope of the Project

#### Significance of the Project
- **To CvSU BSCS Students:** Consolidates focus management, discreet alerts, build crash notifications, and active-recall exam preparation into a single zero-cost, installable web/mobile application accessible on existing smartphones and laptops.
- **To DCS Faculty and System Administrators:** Protects instructional slide decks via per-student approval workflows, 60-second expiring signed links, and auditable access histories while supporting student academic performance.
- **To CEIT and Cavite State University:** Demonstrates practical, locally engineered educational technology aligned with institutional privacy standards (RA 10173) and accessible mobile-first computing.
- **To the Software Engineering Discipline:** Provides a reproducible reference blueprint for deterministic FSM design, clean hardware-transport abstraction (`HardwareTransport`), zero-trust multi-tenant Supabase isolation, and rigorous automated verification in undergraduate capstone systems.

#### Scope and Delimitations (Software-First SE I Boundary)

**Table 1. Software-First SE I Project Scope and Explicit Delimitations**

| Dimension | Explicitly In Scope (COSC 70 — SE I) | Explicitly Out of Scope (Deferred / Future Work) |
| :--- | :--- | :--- |
| **Alert Channels & Hardware** | `Phone Vibration`, `Earbuds Chime` (Soft Chime, Clear Ping, Deep Pulse), `Phone + Earbuds`, `Web Bluetooth` browser pairing, and `Simulated BLE Wristband` (`SimulatedBleTransport` + Demo Control Deck). | Physical ESP32-C3/nRF52 wearable PCB fabrication, firmware flashing, and native Expo Dev Build `react-native-ble-plx` integration (scoped as optional Phase 4 / SE II). |
| **Academic Content & Study Data** | 7 BSCS 3rd-year 2nd-semester subjects (56 lessons, 459 checkpoints, 515 prompts, 6 games, 10-format Custom Exam Builder, 61 admin-gated PDFs / 941 pages); per-account device-local study journal (`AsyncStorage`); guest memory-only mode. | Cross-device cloud synchronization of local study bookmarks, spaced-review marks, and unfinished practice (scoped separately in `docs/cross-device-sync-proposal.md`). |
| **Authentication & Backend** | Verified `@cvsu.edu.ph` email signup/login/recovery, guest skip-to-Home flow, pinned `/admin` portal, 10 isolated `pabantay_*` PostgreSQL tables, 4 Edge Functions, Realtime broadcast, Vercel PWA hosting. | Direct integration with CvSU Student Information System (SIS) or institutional LMS (e.g., Moodle/Google Classroom gradebook sync) and third-party Google OAuth provisioning. |
| **Workstation Monitoring** | Zero-dependency Node.js 22 CLI (`pair`, `run`, `status`) with `0600` config storage, 15s heartbeats, and terminal exit telemetry across Windows, macOS, and Linux. | Full remote terminal log streaming, SSH session multiplexing, or automatic process restart / container orchestration. |

---

## 2. Project Organization

### 2.1 External Interfaces

Astewrist operates within a clearly bounded organizational ecosystem linking the **Parent Organization**, the **Project Team**, the **Proposed Software System**, and the **Customers / End-Users** (Figure 1):

- **Parent Organization (`Cavite State University — CEIT / COSC 70: Software Engineering I`):** Represented by **Prof. Coleen Creus** (Course Instructor), providing academic supervision, template compliance oversight, milestone rubric evaluation (`M1`–`M6`), and formal sign-off on all software engineering deliverables.
- **Primary End-Users (`CvSU BSCS Students`):** Verified `@cvsu.edu.ph` account holders and temporary guest learners who interact with the mobile/web PWA and optional Node.js 22 workstation CLI for focus sessions, alerts, build supervision, and academic review.
- **Administrator / Institutional Client (`DCS / System Administrator`):** Authorized Department of Computer Studies administrator operating the pinned `/admin` portal to audit user directories, approve/deny/revoke private lecture PDF access, and review signed-link issuance logs.

![Figure 1. Astewrist External Interfaces and Organizational Communication Chart.](../diagrams/06-external-interfaces.png)

*Figure 1. Astewrist External Interfaces and Organizational Communication Chart linking the Parent Organization (CvSU CEIT), Project Team, Proposed System, and Customer/End-User boundaries.*

### 2.2 Internal Structure

Team Astewrist (BSCS 3-1) adopts a **flat, functional five-role reporting structure** led by the Project Manager to preserve clear accountability while supporting rapid peer code reviews and parallel module delivery (Figure 2):

1. **Project Manager (Role 01):** Coordinates the 18-week Gantt schedule, WBS work-package completion, risk mitigation, budget tracking, and instructor liaison.
2. **System Analyst (Role 02):** Leads stakeholder problem discovery, SWOT/Fishbone modeling, formal requirement elicitation, UML/ERD specification, and traceability auditing.
3. **Developer 1 — Frontend / Mobile & Study Tools (Role 03):** Owns the 5-tab Expo SDK 58 mobile/web PWA, Light/Navy Dark design system, EN/FIL localization, Academic Reviewer, 6 Lesson Games, Custom Exam Builder, and accessibility compliance.
4. **Developer 2 — Backend / Supabase / CLI / BLE (Role 04):** Owns `@astewrist/core` state machines, `@astewrist/ble` hardware transport and Web Bluetooth integration, audio/vibration engines, 10 `pabantay_*` RLS tables, 4 Deno Edge Functions, and the Node 22 CLI wrapper.
5. **Tester / Documenter (Role 05):** Owns the 126-test Vitest verification suite, headless Chromium UX/motion smoothness audits, peer usability form analysis, and quality control across all five COSC 70 papers.

![Figure 2. Team Astewrist Internal Organization and Five-Role Functional Hierarchy.](../diagrams/07-internal-org-chart.png)

*Figure 2. Team Astewrist Internal Organization and Role Hierarchy (BSCS 3-1) illustrating direct milestone integration under the Project Manager and peer verification across functional roles.*

### 2.3 Roles and Responsibilities

Table 2 maps every core software engineering activity to its nature, supporting quality/management processes, and accountable team roles.

**Table 2. Project Team Roles and Responsibilities Matrix**

| Activity | Nature | Supporting Processes | Responsible Person / Team |
| :--- | :--- | :--- | :--- |
| **1. Project Management & Risk Governance** | Administrative & Coordination | Weekly sprint standups, 18-week Gantt & WBS tracking, change-control authorization, budget monitoring, and instructor milestone reviews | **Project Manager** (with all members reporting weekly) |
| **2. Requirements Elicitation & Systems Analysis** | Analytical & Specification | Stakeholder interviews, SWOT & Ishikawa root-cause modeling, Use Case / ERD / UML Activity diagramming, and Requirements Traceability Matrix (RTM) | **System Analyst** (reviewed by Project Manager & Tester/Documenter) |
| **3. System Architecture & UI/UX Design** | Architectural & Creative | Monorepo workspace boundaries, `HardwareTransport` & GATT contract definition, Light/Navy Dark design tokens, A2 Braces brand system, and zero-reflow motion guidelines | **Developer 1** & **Developer 2** (co-reviewed with System Analyst) |
| **4. Frontend, Study Reviewer & Exam Builder Development** | Software Implementation | Expo Router 5-tab UI, active timer isolation, indexed `"Big O"` search, 56-lesson checkpoints, 6 Lesson Games, Boss Battle, 10-format Custom Exam Builder, and EN/FIL copy | **Developer 1** (peer-reviewed by Developer 2) |
| **5. Backend, Core State Machines, BLE & CLI Development** | Systems & Cloud Engineering | `@astewrist/core` FSMs, `resolveEffectiveAlertOutput`, Web Audio / Vibration / Web Bluetooth, 10 `pabantay_*` RLS tables, 4 Edge Functions, `/admin` RPCs, and Node 22 CLI (`astewrist.mjs`) | **Developer 2** (peer-reviewed by Developer 1) |
| **6. Quality Assurance, Automated Testing & Security Audit** | Verification & Validation | `126` Vitest unit/machine tests, strict `npm run typecheck`, headless Chromium `390×844` DOM/motion checks, RLS/CvSU policy verification, and 54-question peer usability testing | **Tester / Documenter** (defects fixed by Developer 1 & Developer 2) |
| **7. Technical Documentation, Deployment & Turnover** | Documentation & Release Ops | Authoring & formatting 5 COSC 70 papers (PDF & DOCX), Vercel production PWA deployment (`pabantay.vercel.app`), bilingual in-app App Guide, and Win/Mac/Linux CLI setup guides | **Tester / Documenter** & **Project Manager** (technical inputs from Dev 1, Dev 2, SA) |

### 2.4 Deliverables

Table 3 enumerates all tangible documentation, software, cloud, and verification deliverables scheduled across the 18-week semester.

**Table 3. Master Project Deliverables Schedule (1st Semester, A.Y. 2026–2027)**

| ID | Deliverable Name | Category | Acceptance / Verification Criterion | Target Date | Primary Owner |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **D1** | Software Engineering I Title Proposal (`COSC70-TP-01`) | SE I Paper 1 | 3 candidate proposals with approved Title #1 (*Astewrist*) signed by instructor | Aug 31, 2026 | PM & SA |
| **D2** | SWOT and Root-Cause Analysis (`COSC70-SWOT-02`) | SE I Paper 2 | Problem stratification (`A`–`H`), problem prioritization, Ishikawa fishbone & SWOT matrix | Sep 14, 2026 | SA |
| **D3** | Technical Documentation (`COSC70-TD-03`) | SE I Paper 3 | System overview, system interrelationship chart, shaded org chart, module architecture, and API/GATT specs | Oct 05, 2026 | Dev 2 & QA/Doc |
| **D4** | Software Project Management Plan (`COSC70-SPMP-04`, Rev 1.0 → 1.1) | SE I Paper 4 | Complete 7-section plan, synced TOC, architecture/wireframes, Gantt/WBS, 10% contingency PHP budget | Sep 28 / Oct 19, 2026 | PM & Team |
| **D5** | Core State Machines & BLE Simulator (`@astewrist/core`, `@astewrist/ble`) | Software Package | Pure FSMs, 6 haptic patterns, `resolveEffectiveAlertOutput`, `SimulatedBleTransport`, green Vitest | Oct 23, 2026 | Dev 2 |
| **D6** | Expo Mobile/Web PWA, Reviewer & Exam Builder (`apps/mobile`) | Software App | 5-tab PWA, 4 session modes, 7 subjects / 56 lessons / 6 games, 10-format Custom Exam Builder, `/admin` | Nov 16, 2026 | Dev 1 |
| **D7** | Isolated Supabase Cloud Backend & Node 22 CLI (`supabase/`, `packages/cli`) | Cloud & CLI | 10 `pabantay_*` RLS tables, 4 active Edge Functions, 61 private PDFs (62 objects), `astewrist.mjs` CLI | Nov 16, 2026 | Dev 2 |
| **D8** | Software Requirements Specification (`COSC70-SRS-05`, Rev 1.0 → Final) | SE I Paper 5 | IEEE 830 / 29148 compliant SRS with Use Case, ERD, UML Activity diagrams & full RTM | Nov 16 / Dec 22, 2026 | SA & QA/Doc |
| **D9** | Automated QA Suite & Usability Evaluation Report | QA & Evidence | `126/126` Vitest passing, `4/4` workspace typecheck, `build:web`, Chromium `0` DOM churn, 54-Q form | Dec 11, 2026 | QA/Doc |
| **D10** | Production Web Deployment & Capstone Turnover Package | Release | Verified Vercel live build (`pabantay.vercel.app`), bilingual guides, complete PDF & DOCX suite | Dec 22, 2026 | PM & QA/Doc |

---

## 3. Review of Existing Alternatives

### 3.1 Current Student Coping Practices and Existing Tools

Before designing Astewrist, Team Astewrist reviewed five categories of digital and manual tools currently used by CvSU BSCS students to manage study sessions, technical workloads, and course review:

1. **Standalone Pomodoro Timers (e.g., *Forest*, *Pomofocus*):** Encourage fixed 25- or 50-minute focus intervals through countdown timers and gamified streak visuals. However, they lack silent exam-mode enforcement, overnight power-nap vs. stay-awake escalation logic, laptop build monitoring, and integrated university coursework reviewers.
2. **Spaced-Repetition Flashcard Platforms (e.g., *Anki*, *Quizlet*):** Provide proven active-recall scheduling and community decks, yet require students to manually author or import decks per subject, provide no focus/haptic session alerting, do not support editable mathematical bar-chart/weighted-graph exam builders, and frequently gate advanced study modes behind paid subscriptions.
3. **Generic Smartphone Alarms and Commercial Smartwatches:** Offer basic time reminders and wrist vibrations, but smartphone alarms emit disruptive sound in quiet laboratories or exams, while commercial wearables impose a ₱3,000–₱15,000+ hardware cost barrier and cannot natively decode terminal build crash heartbeats or study-mode semantics.
4. **Developer Terminal Notifiers (e.g., *ntfy.sh*, *Slack/Discord Webhooks*):** Allow advanced developers to pipe command outputs to phone push notifications. However, they require manual shell scripting per command, risk accidentally leaking sensitive CLI flags or stdout logs to third-party servers, provide no structured heartbeat-loss watchdog for silently frozen processes, and are completely disconnected from study sessions.
5. **Unindexed Cloud Drive Folders and Chat Groups (e.g., *Google Drive*, *Messenger*):** Remain the default mechanism for circulating CvSU lecture PDFs. Files lack unified full-text concept indexing across all seven subjects, offer zero active-recall checkpoints or mastery diagnostics, and provide weak access-revocation auditing for faculty handouts.

### 3.2 Comparative Feature and Limitation Matrix

Table 4 compares the five existing alternatives against **Astewrist** across eight critical BSCS student and institutional criteria.

**Table 4. Feature and Limitation Comparison Matrix — Existing Alternatives vs. Astewrist**

| Evaluation Criterion | Pomodoro Apps (*Forest / Pomofocus*) | Flashcard Apps (*Anki / Quizlet*) | Phone Alarms / Smartwatches | CLI Notifiers (*ntfy / Webhooks*) | Raw Drive PDF Folders | **Astewrist (Proposed)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Multi-Mode Focus (`Deep Work`, `Exam`, `Overnight`, `Build`)** | Partial (Focus only) | None | None | None | None | **Full (4 Modes + Power Nap / Stay Awake)** |
| **2. Strict Silent-Exam Safety Guarantee** | None (relies on OS mute) | N/A | None (audio risk) | None | N/A | **Enforced (`willPlayAudio = false`)** |
| **3. Hardware-Free Multi-Channel Alerts (Vibration + Earbuds + BLE)** | Audio / Push only | None | Hardware cost (₱3k–₱15k+) | Push only | None | **Full (Phone, Earbuds, Web BT, Sim BLE)** |
| **4. Laptop CLI Heartbeat Watch (`15s` ping / `>45s` stall)** | None | None | None | Manual script; no stall watchdog | None | **Built-in (`astewrist run`, zero stdout leak)** |
| **5. CvSU 7-Subject Reviewer, Games & Visual Custom Exams** | None | Manual decks; no graph exams | None | None | Passive PDFs only | **Full (56 lessons, 6 games, 10 exam formats)** |
| **6. Private PDF Access Control & 60s Signed Audit Logging** | N/A | None | N/A | N/A | Basic link share | **Admin-approved + 60s signed URL + audit** |
| **7. Bilingual Interface (`English` & `Filipino`)** | English-centric | Mostly English | OS-dependent | English only | N/A | **Full EN / FIL runtime toggle** |
| **8. Student Financial Cost** | Freemium / Paid | Freemium (Quizlet Plus) | High hardware cost | Free / Self-host | Free | **₱0.00 to students (Web/Mobile PWA)** |

### 3.3 Synthesis and Best-Practice Adoption

Rather than discarding validated productivity practices, Astewrist synthesizes the strongest principles from each alternative into a cohesive, student-accessible architecture:

- **From Pomodoro Timers:** Adopts structured focus-and-break pacing (5–90 minute presets with optional eye-break and hydration nudges) and ambient synthetic sound loops (`Rain`, `Ocean`, `Forest`, `Stream`, `Campfire`, `Café`, plus brown/pink/white noise), while adding strict silent overrides during examinations.
- **From Spaced-Repetition Platforms:** Adopts active recall, confidence rating, and missed-question retry queues, while correcting misleading mastery metrics by separating unique coverage, correct counts, last-quiz outcomes, and timed missed-review wait windows.
- **From Calm Wearables:** Adopts six distinguishable tactile rhythms and progressive Stage 1→2→3 escalation, while removing the hardware barrier by synthesizing equivalent rhythms over standard phone vibration and Bluetooth earbuds with audio ducking.
- **From Developer CLI Hooks:** Adopts frictionless terminal wrapping (`astewrist run <command>`), while guaranteeing zero shell-injection exposure (`shell: false`), zero argument/stdout upload, `0600` token storage, and automated `>45s` server-side stall detection.

---

## 4. Approach to be Taken in This Subject

### 4.1 Theoretical Framework and Development Methods

Astewrist's engineering methodology combines five rigorous software engineering and cognitive science frameworks:

1. **Agile-Iterative Software Development Life Cycle (SDLC):** Work progresses across 18 weeks in six milestone-anchored iterations (`M1`–`M6`). Each iteration delivers testable increments—progressing from problem modeling and pure state machines to mobile/web UI, cloud RLS, automated QA, and live deployment—enabling early instructor feedback and controlled scope refinement.
2. **Deterministic Finite State Machine (FSM) Modeling:** Time-sensitive session lifecycles (`session-machine.ts`), escalating alerts (`escalation-engine.ts`), device/job health evaluation (`safety-net.ts`), and effective alert channel routing (`effective-alert-output.ts`) are engineered as pure, side-effect-free TypeScript functions operating on explicit timestamps. This guarantees reproducible behavior across midnight rollovers, pause/resume cycles, and offline transitions.
3. **Active Recall, Spaced Repetition & Honest Mastery Telemetry:** Grounded in Roediger and Karpicke's test-enhanced learning research and Ebbinghaus forgetting-curve intervals, the Reviewer emphasizes retrieval practice (flashcards, typed recall, matching, 6 lesson games, Boss Battle, visual custom exams). Honest progress models (`lessonProgress`, `missedReviewStatus`, `summarizeQuizOutcome`) guard against false mastery by requiring `>=2` questions before declaring topic strengths and surfacing exact remaining wait times for missed-card reviews.
4. **Calm Technology & Progressive Multi-Channel Haptic Escalation:** Drawing from Weiser and Brown's Calm Technology principles, Astewrist operates unobtrusively at the periphery (`Armed` state, zero unnecessary visual clutter) and communicates urgency proportionally via 6 distinct rhythmic signatures that escalate cleanly from gentle nudge (Stage 1) to stronger pulse (Stage 2) to continuous alert (Stage 3) until acknowledged.
5. **Zero-Trust Row Level Security (RLS) & Privacy by Design:** Security is enforced at the PostgreSQL database and Deno Edge Function layers rather than trusting client bundles. Verified `@cvsu.edu.ph` eligibility checks run server-side, every user table enforces `(select auth.uid())` RLS policies, CLI tokens are SHA-256 hashed, and private lecture PDFs are served solely through 60-second server-signed links following explicit administrator approval.

### 4.2 Rationale for the Selected Framework and Methods

- **Why Agile-Iterative over Pure Waterfall:** Student UX discoveries—such as separating `Power nap` from `Stay awake`, eliminating active-timer DOM churn, and refining mobile-native touch animations—emerge most clearly through working prototypes tested on real mobile viewports. Iterative cycles capture these insights without derailing fixed COSC 70 deadlines.
- **Why Pure FSMs over Ad-Hoc UI Timers:** Embedding alert escalation logic inside React component timers commonly produces race conditions, duplicate triggers on rapid taps, and broken midnight schedules. Isolating FSMs inside `@astewrist/core` enables `100%` deterministic verification under controlled virtual clocks via Vitest.
- **Why Software-First Multi-Channel Abstraction (`HardwareTransport`):** Decoupling application logic from physical BLE via a shared TypeScript transport interface allows identical alert testing on `SimulatedBleTransport`, `Web Bluetooth`, `Phone Vibration`, and `Earbuds Chime` today while guaranteeing clean drop-in support for physical ESP32/nRF52 hardware in Phase 4.

### 4.3 Technologies Considered and Selected

Table 5 summarizes the technology trade-off analysis and justifies every layer of Astewrist's production stack.

**Table 5. Technology Stack Evaluation and Selection Matrix**

| Architecture Layer | Alternatives Considered | Selected Technology (Verified Version) | Technical Justification & Advantage Over Alternatives |
| :--- | :--- | :--- | :--- |
| **Mobile & Web PWA Framework** | Flutter, Native Android (Kotlin), Plain React SPA | **Expo SDK `58.1.3`**, **Expo Router `58.1.0`**, **React `19.3.0`**, **React Native `0.88.2`**, **TypeScript `6.0.3`** | Single TypeScript codebase deploys instantly to web PWA (`pabantay.vercel.app`) and Android/iOS targets with file-based routing (`apps/mobile/app/`), zero-cost student access via browser install, and compile-time type safety. |
| **State, Validation & Motion** | Redux Toolkit, MobX, CSS-only transitions | **Zustand `5.1.0`**, **Zod**, **React Native Reanimated `4.7`**, custom `controls.css` | Lightweight selector-based Zustand subscriptions isolate 1-second timer ticks to leaf components (`0` non-timer DOM mutations); Zod enforces strict schema contracts; Reanimated + CSS Grid disclosures achieve smooth 60/120fps motion with reduced-motion fallback. |
| **Cloud Database, Auth & Storage** | Firebase Firestore, Self-hosted MySQL/Express, PocketBase | **Supabase** (**PostgreSQL `17`**, Auth, Realtime, Private Storage, 4 Deno Edge Functions, `@supabase/supabase-js 2.120.0`) | Relational integrity + native SQL Row Level Security (`(select auth.uid())`), server-side Edge Functions for 60s signed PDF links and CLI token exchange, Realtime WebSocket broadcast, and ₱0.00 free tier. |
| **Edge Web Hosting & CI/CD** | Netlify, GitHub Pages, Self-hosted VPS | **Vercel Edge CDN** (`pabantay.vercel.app`) | Automatic Git-driven production builds (`npm run build:web`), HTTPS/TLS 1.3 edge caching, SPA rewrites, and zero server-maintenance overhead. |
| **Workstation Build CLI** | Python `click` script, Go binary, Bash `curl` wrapper | **Node.js `22.22.1` Zero-Dependency ESM CLI** (`packages/cli/astewrist.mjs`) | Zero `npm install` bloat on student laptops; native `fetch`, `crypto`, and `child_process.spawn(..., { shell: false })` run identically across Windows, macOS, and Linux with `0600` local token storage. |
| **Multi-Channel Alert & BLE APIs** | Proprietary smartwatch SDKs, Native-only audio | **Web Audio API**, **Vibration API**, **Web Bluetooth API**, **`expo-audio`**, **`@astewrist/ble`** (`HardwareTransport`) | Enables instant hardware-free alerts (3 earbud tone styles, 24 WAV cues, 6 vibration rhythms) plus browser BLE pairing and seamless simulated-band demos via identical 4-byte GATT frames. |
| **Automated QA & Verification** | Jest (legacy), Manual QA only | **Vitest `5.1.0`** (`126` tests / `16` files), **TypeScript `tsc`**, **Headless Chromium (`390×844`)** | Sub-second TypeScript test execution with controlled fake timers for FSM verification, combined with automated mobile-viewport DOM and layout checks. |

> **Namespace & Shared-Infrastructure Isolation Note:** The official product brand is **Astewrist**. Because Supabase free-tier accounts enforce a two-project quota, Astewrist shares Supabase project ref `ginpooevqszyhvwvnqct` with an earlier project (*Pagising*). To preserve strict schema isolation and live deployment continuity, all Astewrist database tables (`pabantay_*`), Edge Functions (`pabantay-*`), private bucket (`pabantay_reviewer`), CLI token prefix (`pbt_`), and production web URL (`https://pabantay.vercel.app`) retain the `pabantay` technical namespace prefix. Astewrist code has **zero access** to any Pagising table.

---

## 5. System Design

### 5.1 Requirements

All system requirements are stated as verifiable, testable **"The system shall..."** specifications traceable to COSC 70 SRS deliverables and automated test suites.

#### 5.1.1 Functional Requirements

**Table 6. Functional Requirements (REQ-F01 through REQ-F12)**

| Req. ID | Capability | Requirement Statement |
| :--- | :--- | :--- |
| `REQ-F01` | Onboarding & Auth | The system shall provide an animated launch intro and onboarding flow supporting verified `@cvsu.edu.ph` signup, login, password recovery via `/login`, and guest access (`Skip for now`) with temporary local storage. |
| `REQ-F02` | 4 Session Modes | The system shall allow students to configure and run `Deep Work` (5–90 min presets, optional breaks, 9 ambient sound loops), `Quiz/Exam`, `Overnight`, and `Build` sessions with required names, contextual quick-fill chips, and Home one-tap `Quick focus`. |
| `REQ-F03` | Overnight Presets | The system shall separate `Overnight` into independent `Power nap` (live midnight-safe wake time, zero pre-wake alerts, post-wake Stage 1→2→3 escalation) and `Stay awake` (configurable check-ins) modes. |
| `REQ-F04` | Multi-Channel Alerts | The system shall route all 6 alert patterns (`WELLNESS_NUDGE`, `TIMER_JOB_WAKEUP`, `JOB_CRASH_ERROR`, `FIND_WRISTBAND`, `LOW_BATTERY`, `CONNECTION_LOST`) across `BLE Wristband`, `Phone Vibration`, `Earbuds Chime` (3 tone styles, 3 volumes), and `Phone + Earbuds` via `resolveEffectiveAlertOutput()`. |
| `REQ-F05` | Escalation & Confirm | The system shall escalate unacknowledged alerts across Stage 1 (gentle pulse), Stage 2 (stronger pulse), and Stage 3 (continuous alert) until explicitly confirmed via wristband tap or on-screen confirmation action. |
| `REQ-F06` | Safety Net & Log | The system shall detect wristband disconnects (suppressed in no-wristband modes), low battery (`<20%`), and stale CLI heartbeats (`>45s`), recording date-grouped filterable logs and actionable Notifications inbox alerts. |
| `REQ-F07` | Workstation CLI | The system shall allow verified users to generate 6-digit pairing codes, pair laptops via `astewrist pair`, and wrap commands via `astewrist run` to broadcast `started`, 15-second `heartbeat`, `finishing`, `completed`, and `crashed` job events. |
| `REQ-F08` | 7-Subject Reviewer | The system shall provide 7 BSCS 3-2 subjects spanning 56 lesson groups, 459 guided checkpoints, and 515 flashcard/quiz prompts with indexed full-text concept search (e.g., `"Big O"` → `COSC 90 Lesson 2`), direct practice CTAs, and hidden quiz answers. |
| `REQ-F09` | Lesson Games | The system shall deliver 6 interactive lesson puzzles (`Case Sort` with 224 examples, `Word Forge`, `Letter Rescue`, `Concept Hunt`, `Spot the Swap`, `Reason Builder`), `Lesson Quest`, and `Boss Battle` with 3-star scoring and local best-score persistence. |
| `REQ-F10` | Custom & Mock Exams | The system shall support Mixed, Subject, and Lesson Mock Exams and a Custom Exam Builder covering 10 question formats (including editable bar-chart statistics and weighted-graph shortest-path/MST problems) with absolute deadline timers and missed-item retry. |
| `REQ-F11` | Honest Mastery & Brief | The system shall distinguish lesson coverage, correct answers, and last-quiz scores, display real missed-review timing (`missedReviewStatus`), apply a `>=2`-item strength guard in post-quiz summaries, and recommend next tasks across `5m–60m` budgets. |
| `REQ-F12` | Admin PDF Portal | The system shall route authorized administrators to `/admin` to audit account directories, approve/deny/revoke per-student access to 61 private lecture PDFs (941 pages), and view server-recorded link issuance logs. |

#### 5.1.2 Design, Security, Safety & Reliability, and Performance Requirements

**Table 7. Design, Security, Safety & Reliability, and Performance Requirements**

| Req. ID | Category | Requirement Statement |
| :--- | :--- | :--- |
| `REQ-D01` | Design | The system shall default to Midnight Navy Dark Mode (`#0A1224` / `#111C36`) with instant Light Mode switching (`#FFFFFF` / `#F8F9FE`), A2 Braces brand identity, and `Inter` / `JetBrains Mono` typography. |
| `REQ-D02` | Design | The system shall provide runtime English (`EN`) and Filipino (`FIL`) localization across navigation, focus controls, legal pages, and in-app help guides. |
| `REQ-D03` | Design | The system shall enforce `>=44px` touch targets, `>=16px` input font sizes, badge+label accessibility cues without color-only dots, and full OS `prefers-reduced-motion` compliance. |
| `REQ-D04` | Design | The system shall encapsulate BLE communication behind `HardwareTransport` using standardized 4-byte GATT frames (`[patternId, intensityPct, stage, repeat]`) and UUID `6e400001-b5a3-f393-e0a9-e50e24dcca9e`. |
| `REQ-S01` | Security | The system shall validate `@cvsu.edu.ph` email eligibility and confirmed authentication state in both client routes and Edge Functions before permitting synced student writes. |
| `REQ-S02` | Security | The system shall enforce PostgreSQL RLS via `(select auth.uid())` across all 10 `pabantay_*` tables and shall maintain zero read/write access to co-hosted Pagising tables. |
| `REQ-S03` | Security | The system shall SHA-256 hash `pbt_...` CLI tokens server-side, store local credentials with POSIX `0600` permissions, execute wrapped commands with `shell: false`, and upload zero CLI arguments, env vars, or stdout. |
| `REQ-S04` | Security | The system shall block direct client reads on private bucket `pabantay_reviewer` and serve PDFs strictly via 60-second server-signed URLs audited in `pabantay_pdf_links` without persisting raw URLs. |
| `REQ-S05` | Security | The system shall gate `/admin` via pinned user ID, server-managed `pabantay_admin` metadata, password login, and active RPC checks, clearing memory-only admin state on blur, sign-out, or 10-minute idle timeout. |
| `REQ-S06` | Security | The system shall confine guest study data to volatile memory, reset state completely on sign-out, and publish bilingual Terms and Privacy notices aligned with Republic Act No. 10173. |
| `REQ-R01` | Safety / Rel. | The system shall strictly enforce `willPlayAudio = false` in `Quiz/Exam` mode regardless of selected alert channel, preventing accidental audio playback during silent exams. |
| `REQ-R02` | Safety / Rel. | The system shall guard session starts with a `<600ms` rapid-tap debounce and display `SessionReplaceModal` before replacing any active session. |
| `REQ-R03` | Safety / Rel. | The system shall surface honest web vibration capability and visible-tab notices alongside a direct `Test vibration` button whenever browser vibration is selected. |
| `REQ-R04` | Safety / Rel. | The system shall calculate alerts across midnight boundaries accurately and serve a public-asset offline Service Worker (`sw.js`) excluding signed PDF links and private account responses. |
| `REQ-P01` | Performance | The system shall isolate 1-second timer updates to leaf components, maintaining `0` non-timer DOM mutations per 15–30 second active window on emulated mobile viewports (`390×844`). |
| `REQ-P02` | Performance | The system shall execute segmented tabs, progress rings, swipe cards, and CSS Grid disclosures on the UI/compositor thread with `75ms`–`150ms` tactile press response. |
| `REQ-P03` | Performance | The system shall complete cached full-text concept search queries across all 56 lessons and 515 prompts within `<150ms` on mobile browsers. |
| `REQ-P04` | Performance | The system shall render the Vercel-hosted PWA interactive within `<=3.0s` on standard student mobile broadband and propagate Realtime CLI job broadcasts within `<2.0s`. |

### 5.2 Resources

Table 8 inventories the hardware, software, cloud, and virtual QA resources required to execute and validate Astewrist within student resource constraints.

**Table 8. Project Resource Inventory**

| Resource Category | Specific Resources / Assets | Quantity / Tier | Purpose in Project Lifecycle |
| :--- | :--- | :--- | :--- |
| **Development & Test Hardware** | Team member laptops (Linux/Windows/macOS, >=8 GB RAM); student Android & iOS smartphones; Bluetooth earbuds; optional ESP32-C3 + DRV2605L + LRA bench kit | 5 laptops, 3–5 phones, 2+ earbuds, 1 optional BLE kit | Local coding, Node 22 CLI testing, mobile PWA install checks, Bluetooth audio ducking tests, optional Phase 4 GATT bench checks |
| **Software & Development Stack** | VS Code, Git `2.56.1`, Node.js `22.22.1`, npm `9.2.0`, TypeScript `6.0.3`, Expo SDK `58.1.3`, React `19.3.0`, React Native `0.88.2`, Zustand `5.1.0`, Reanimated `4.7`, Vitest `5.1.0`, Supabase CLI, Figma Education | Open-source / Free academic licenses | Full-stack monorepo development, deterministic unit testing, audio WAV generation, UI prototyping, and version control |
| **Cloud & Server Infrastructure** | Vercel Hobby (`astewrist` / `pabantay.vercel.app`), Supabase Free Tier (`ginpooevqszyhvwvnqct`: PostgreSQL 17, Auth, Realtime, 4 Edge Functions, `pabantay_reviewer` private bucket), GitHub (`Gianeuz/Astewrist`) | Free production-grade hobby/academic tiers | Edge web PWA hosting, isolated RLS persistence, CLI event broadcast, secure PDF signing, and Git CI/CD |
| **Virtual & QA Testing Resources** | `SimulatedBleTransport` + in-app Demo Control Deck, Headless Chromium (`390×844` emulated mobile viewport), Vitest fake-clock harness, Google Apps Script 54-question Usability Evaluation Form (`scripts/create-feedback-form.gs`) | Built-in / Zero-cost tooling | Hardware-free BLE & escalation verification, DOM/motion regression auditing, and structured classmate usability testing |

### 5.3 System Overview

Astewrist is structured as a **four-layer distributed architecture** separating deterministic local execution from zero-trust cloud telemetry and edge delivery (Figure 3):

1. **Client Layer (`apps/mobile`, `@astewrist/core`, `@astewrist/ble`):** A cross-platform Expo SDK 58 / React 19.3 mobile and web PWA hosting the 5-tab interface (`Home`, `Session`, `Reviewer`, `Activity Log`, `Settings`), central Zustand store, offline public-asset Service Worker, per-account local Study Journal, pure FSM engines, and multi-channel alert coordinator (Phone Vibration, Earbuds Chime, Web Bluetooth, Simulated BLE Wristband).
2. **Developer Workstation Layer (`packages/cli/astewrist.mjs`):** A zero-dependency Node.js 22 CLI wrapper installed on the student's laptop that authenticates via a `0600`-protected `pbt_...` token, spawns builds directly (`shell: false`), emits 15-second heartbeats, and notifies the cloud upon finishing or crash without transmitting command arguments or terminal output.
3. **Edge Delivery Layer (Vercel Global CDN):** Serves the statically exported Expo PWA bundle (`apps/mobile/dist`) at `https://pabantay.vercel.app` over HTTPS/TLS 1.3 with automatic GitHub `main` deployments and SPA routing.
4. **Isolated Supabase Cloud Backend (`ginpooevqszyhvwvnqct`):** Comprises Supabase Auth with verified `@cvsu.edu.ph` eligibility checks, 10 strictly isolated RLS-enabled `pabantay_*` PostgreSQL 17 tables, Realtime WebSocket broadcast (`pabantay:user:<uid>`), 4 Deno Edge Functions (`pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`, `pabantay-reviewer-pdf`), and the private `pabantay_reviewer` PDF vault.

![Figure 3. Astewrist High-Level System Architecture.](../diagrams/08-system-architecture.png)

*Figure 3. High-Level System Architecture of Astewrist illustrating the Client Layer, Workstation CLI Layer, Vercel Edge Delivery Layer, and Isolated Supabase Cloud Backend.*

#### Annotated Prototype and User Interface Wireframe Showcase

To validate user workflows prior to final deployment, Team Astewrist built and verified the live mobile-web prototype across all primary student touchpoints. Figures 4 through 6 showcase ten captured screens from the working `390×844` Midnight Navy Dark UI:

- **Figure 4 — Onboarding, Home Dashboard & Session Setup:** (a) *Welcome Screen* (`welcome.png`) features an interactive 25–120 minute focus timer preview alongside verified CvSU account creation/login and guest `Skip for now`; (b) *Home Dashboard* (`home.png`) unifies Today's focus goal ring, `Daily Insight & Tasks`, one-tap `Quick focus`, and time-budgeted `Recommended next` (`5m–60m`); (c) *Session Setup* (`modes-deep.png`) presents the 2×2 mode picker (`Deep Work`, `Quiz/Exam`, `Overnight`, `Build`), duration selector, required session name, and contextual suggestions.
- **Figure 5 — Active Session, Alert Output & Laptop CLI Pairing:** (d) *Active Session* (`focus.png`) renders a calm solid-blue `#2857DB` countdown hero, plain-language `Next alert` timestamp, honest web vibration notice, and armed Stage 1→2→3 escalation schedule; (e) *Alert Output & Wristband Hub* (`band-pair.png`) configures `Phone + Earbuds`, `Web Bluetooth` or simulated band pairing, earbud chime styles (`Soft Chime`, `Clear Ping`, `Deep Pulse`), volume, and vibration strength; (f) *Connect Laptop CLI* (`cli.png`) provides a bilingual Windows/macOS/Linux step-by-step Node 22 pairing and job-testing guide.
- **Figure 6 — Academic Reviewer, Lesson Games, Custom Exam Builder & Activity Log:** (g) *Academic Reviewer* (`reviewer-subjects.png`) displays the active mini-timer bar, `Subjects | Practice & Tools` switcher, full-text concept search, and the 7 third-year subjects with honest `Not started` progress; (h) *Lesson Games Hub* (`games-hub.png`) launches `Lesson Quest`, `Boss Battle`, and six puzzle boards with 3-star tracking; (i) *Custom Exam Builder* (`builder.png`) supports visual bar-chart/graph challenges, presets, and subject/lesson filtering across all 56 lessons; (j) *Activity & Protection History* (`activity-log.png`) logs chronological CLI job completions, Safety Net alerts, and student confirmations with category filters.

*(See HTML/PDF/DOCX visual grids embedding `welcome.png`, `home.png`, `modes-deep.png`, `focus.png`, `band-pair.png`, `cli.png`, `reviewer-subjects.png`, `games-hub.png`, `builder.png`, and `activity-log.png` from `commercial/public/screens/`.)*

---

## 6. Project Timeline

### 6.1 Gantt Chart

The Astewrist project spans **18 weeks** across the **1st Semester, A.Y. 2026–2027 (August 24, 2026 – December 22, 2026)**, structured into seven overlapping execution phases (`P1`–`P7`) and six instructor-reviewed milestone gates (`M1`–`M6`) (Figure 7).

![Figure 7. Astewrist 18-Week Project Schedule (Gantt Chart).](../diagrams/09-gantt-chart.png)

*Figure 7. Astewrist 18-Week Gantt Chart (Weeks W1–W18, August 24 – December 22, 2026) detailing phase windows `P1`–`P7` and formal milestone deliverables `M1`–`M6`.*

Table 9 summarizes each Gantt phase window, duration, associated milestone gate, and primary exit deliverable.

**Table 9. Project Schedule Phases and Milestone Summary (Weeks W1–W18)**

| Phase | Phase / Deliverable Track | Schedule Window | Duration | Milestone Gate & Exit Deliverable | Lead Owner(s) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **P1** | Project Initiation & Title Proposal | W1–W2 (Aug 24 – Sep 06) | 2 weeks | **M1 — Aug 31, 2026:** Title Proposal (`COSC70-TP-01`) approved | PM & SA |
| **P2** | SWOT Analysis & Stakeholder Problem Study | W2–W4 (Sep 01 – Sep 18) | 3 weeks | **M2 — Sep 14, 2026:** SWOT & Root-Cause Paper (`COSC70-SWOT-02`) | SA |
| **P3** | System Architecture, Schema & Technical Docs | W4–W7 (Sep 14 – Oct 09) | 4 weeks | **M3 — Oct 05, 2026:** Technical Documentation (`COSC70-TD-03`) | Dev 2 & QA/Doc |
| **P4** | Project Plan, Core State Machines & BLE Simulator | W6–W9 (Sep 28 – Oct 23) | 4 weeks | **M4 — Oct 19, 2026:** Final Project Plan Rev 1.1 (`COSC70-SPMP-04`) + Core FSMs | PM & Dev 2 |
| **P5** | Expo UI, Reviewer, Exam Builder & Cloud/CLI | W8–W13 (Oct 12 – Nov 20) | 6 weeks | **M5 — Nov 16, 2026:** Feature-complete PWA/CLI/Backend + SRS v1.0 (`COSC70-SRS-05`) | Dev 1, Dev 2 & SA |
| **P6** | Vitest QA (126 Tests), UX & Security Hardening | W13–W16 (Nov 16 – Dec 11) | 4 weeks | Automated `126/126` tests, Chromium UX/motion audit, RLS check & peer usability QA | QA/Doc, Dev 1 & Dev 2 |
| **P7** | Final SRS v1.1, Deploy Verification & Turnover | W16–W18 (Dec 07 – Dec 22) | 3 weeks | **M6 — Dec 22, 2026:** Final SRS v1.1, verified Vercel deploy & complete 5-paper turnover | All Team Members |

### 6.2 Work Breakdown Structure

Figure 8 decomposes `1.0 Astewrist SE I Project` into **6 Level-1 Deliverable Phases (`1.1`–`1.6`)** and **18 Level-2 Trackable Work Packages (`1.1.1`–`1.6.3`)**, ensuring 100% scope coverage without overlapping ownership.

![Figure 8. Astewrist Work Breakdown Structure (WBS).](../diagrams/10-wbs-diagram.png)

*Figure 8. Three-Level Deliverable-Oriented Work Breakdown Structure (WBS) decomposing the Astewrist COSC 70 lifecycle into 6 major phases and 18 trackable work packages.*

Table 10 provides the companion WBS Work-Package Dictionary linking every package code to its concrete engineering artifacts and responsible owner.

**Table 10. Work Breakdown Structure (WBS) Work-Package Dictionary**

| Phase | WBS Code | Work Package | Concrete Output / Engineering Artifact | Accountable Owner |
| :--- | :---: | :--- | :--- | :--- |
| **1.1 Project Initiation** | `1.1.1` | Problem Scoping | Stakeholder workflow audit, Problem Codes `A`–`H` baseline | System Analyst |
| | `1.1.2` | Title Proposal | 3 candidate proposals & approved *Astewrist* proposal (`COSC70-TP-01`) | Project Manager |
| | `1.1.3` | SWOT & Fishbone | Problem stratification, Ishikawa fishbone & SWOT matrix (`COSC70-SWOT-02`) | System Analyst |
| **1.2 Requirements & Plan** | `1.2.1` | Technical Docs | System overview, shaded org chart & module breakdown (`COSC70-TD-03`) | Developer 2 & QA/Doc |
| | `1.2.2` | Project Plan & Budget | 18-wk Gantt, WBS, risk governance & PHP budget (`COSC70-SPMP-04`) | Project Manager |
| | `1.2.3` | SRS & UML / ERD | Formal FR/NFR catalog, Use Case, ERD, Activity UML (`COSC70-SRS-05`) | System Analyst |
| **1.3 Architecture & Design** | `1.3.1` | Monorepo & Schemas | npm workspaces, Zod domain schemas & 4-byte BLE GATT specification | Developer 2 |
| | `1.3.2` | Light / Navy UI Tokens | A2 Braces brand SVGs, `tokens.ts`, `motionTokens.ts`, EN/FIL dictionary | Developer 1 |
| | `1.3.3` | Supabase RLS Schema | 10 `pabantay_*` tables, RLS policies, Realtime publications, PDF bucket | Developer 2 |
| **1.4 Software Development** | `1.4.1` | Focus & Haptic Engine | 4 session modes, 6 patterns, earbud synth/24 WAVs, `SimulatedBleTransport` | Developer 2 & Dev 1 |
| | `1.4.2` | Reviewer & Exam Suite | 7 subjects / 56 lessons, `"Big O"` search, 6 games, 10-format Exam Builder | Developer 1 |
| | `1.4.3` | CLI & Admin PDF Portal | `astewrist.mjs` CLI, 4 Edge Functions, `/admin` dashboard & 60s PDF signer | Developer 2 |
| **1.5 Testing & QA** | `1.5.1` | Vitest Machine Tests | `126` automated tests across `16` suites + `4/4` workspace `typecheck` | Tester / Documenter |
| | `1.5.2` | Browser / Mobile QA | Headless Chromium `390×844` audit (`0` DOM churn), motion & 54-Q peer form | Tester / Documenter |
| | `1.5.3` | Security & RLS Audit | `@cvsu.edu.ph` auth checks, zero Pagising access, PDF gate & CLI `0600` audit | Dev 2 & QA/Doc |
| **1.6 Deploy & Handover** | `1.6.1` | Vercel Web & PWA | Production static export (`dist/`), `sw.js` offline shell & `pabantay.vercel.app` | Developer 1 & Dev 2 |
| | `1.6.2` | User & CLI Guides | Bilingual in-app App Guide (`page=tour`) & Win/Mac/Linux CLI setup guide | Tester / Documenter |
| | `1.6.3` | Final SE I Papers | Complete 5-paper PDF & editable DOCX package signed for final submission | Project Manager & QA/Doc |

---

## 7. Budget Allocation

### 7.1 Estimated Costs

Astewrist is deliberately architected around open-source tooling and zero-cost academic/hobby cloud tiers so that student out-of-pocket expenses remain transparent, minimal, and proportional to SE I deliverables. Table 11 details all estimated direct costs in Philippine Pesos (₱), classifying each line item as either `One-Time` or `Recurring`.

**Table 11. Detailed Itemized Project Cost Breakdown (Philippine Pesos, PHP ₱)**

| Category | Item Description | Qty & Duration | Cost Type | Unit Cost (₱) | Subtotal (₱) | Contribution to Project Success |
| :--- | :--- | :--- | :---: | ---: | ---: | :--- |
| **Cloud Hosting & Backend Services** | Vercel Hobby Plan (`pabantay.vercel.app` global CDN + Git auto-deploy) | 1 project × 4 months | Recurring | ₱0.00 | ₱0.00 | Provides zero-cost HTTPS/TLS 1.3 web PWA hosting for demos and student access |
| | Supabase Free Tier (`ginpooevqszyhvwvnqct`: PostgreSQL 17, Auth, Realtime, 4 Edge Functions, Private PDF Storage) | 1 project × 4 months | Recurring | ₱0.00 | ₱0.00 | Powers zero-trust RLS persistence, CLI job broadcast, and 60s signed PDF access |
| | GitHub Free Repository (`Gianeuz/Astewrist`) | 1 repo × 4 months | Recurring | ₱0.00 | ₱0.00 | Enables team version control, PR review, and automated Vercel deployment triggers |
| **Software Licenses & Dev Tools** | VS Code, Node.js 22 LTS, TypeScript 6.0, Expo SDK 58, Vitest 5.1, Supabase CLI, Figma Education | 5 seats × 18 weeks | One-Time (OSS/Edu) | ₱0.00 | ₱0.00 | Eliminates proprietary software licensing costs while preserving industry-grade tooling |
| **Development Utilities** | Shared team internet connectivity & workstation electricity allowance (5 BSCS team members × 4 active months) | 5 members × 4 months | Recurring | ₱300.00 / mo | ₱6,000.00 | Sustains remote collaboration, cloud database sync, Expo builds, and online testing |
| **Optional Phase 4 Hardware Reference Kit** | ESP32-C3/S3 Bluetooth Low Energy microcontroller dev board | 1 unit (Bench ref) | One-Time | ₱450.00 | ₱450.00 | Optional bench target for validating 4-byte GATT haptic payload reception |
| | DRV2605L I2C haptic driver module + LRA linear resonant actuator motor | 1 set (Bench ref) | One-Time | ₱650.00 | ₱650.00 | Optional tactile actuator for physical waveform verification of the 6 buzz patterns |
| | 3.7V 500 mAh LiPo battery + TP4056 USB-C charger + breadboard/jumper kit | 1 set (Bench ref) | One-Time | ₱450.00 | ₱450.00 | Supports untethered battery-level GATT (`0x2A19`) and `<20%` low-battery bench tests |
| | Silicone wrist strap & 3D-printed/acrylic prototype test enclosure | 1 unit (Bench ref) | One-Time | ₱300.00 | ₱300.00 | Houses optional bench electronics safely during capstone demonstration |
| **Documentation, Printing & Binding** | Draft prints, color-diagram pages, and bound final submissions for all 5 COSC 70 papers (instructor + team copies) | 5 paper sets (Semester) | One-Time | ₱240.00 / set | ₱1,200.00 | Meets formal CvSU CEIT printed submission and panel inspection standards |
| **Pilot Testing & Campus Logistics** | Indang campus testing commute, printed walkthrough cards, and light refreshments for 10–15 BSCS peer usability testers | 1 batch (W14–W16) | One-Time | ₱950.00 | ₱950.00 | Supports structured classmate usability evaluation via the 54-question Google Form |
| **Subtotal Estimated Direct Expenses** | *Sum of all itemized direct project costs prior to contingency reserve* | — | — | — | **₱10,000.00** | *Covers full 18-week software delivery, documentation, QA, and optional BLE bench* |

### 7.2 Total Projected Budget

Table 12 consolidates all cost categories and adds a **10% Contingency Fund (`₱1,000.00`)** to arrive at the **Grand Total Projected Budget (`₱11,000.00`)**.

**Table 12. Total Projected Budget Summary with 10% Contingency Reserve**

| Budget Category | Cost Classification | Allocated Amount (₱) | Share of Grand Total |
| :--- | :--- | ---: | ---: |
| 1. Cloud Hosting & Backend Services (Vercel, Supabase, GitHub) | Recurring (Free Tiers) | ₱0.00 | 0.0% |
| 2. Software Licenses & Development Tools (Open-Source / Edu) | One-Time (OSS/Edu) | ₱0.00 | 0.0% |
| 3. Development Utilities (Internet & Electricity — 5 members × 4 mos) | Recurring | ₱6,000.00 | 54.5% |
| 4. Optional Phase 4 Hardware Reference Kit (ESP32 + DRV2605L/LRA + Power + Case) | One-Time | ₱1,850.00 | 16.8% |
| 5. Documentation, Printing & Binding (5 COSC 70 Papers) | One-Time | ₱1,200.00 | 10.9% |
| 6. Pilot Testing & Campus Usability Logistics (W14–W16) | One-Time | ₱950.00 | 8.6% |
| **Subtotal Estimated Direct Expenses** | **Base Project Cost** | **₱10,000.00** | **90.9%** |
| **7. Contingency Fund (10% of Direct Expenses)** | **Risk Reserve** | **₱1,000.00** | **9.1%** |
| **GRAND TOTAL PROJECTED BUDGET** | **Total Semester Allocation** | **₱11,000.00** | **100.0%** |

*Note: Individual category percentages are rounded to one decimal place; exact subtotal (90.91%) plus contingency (9.09%) equals 100.0%.*

#### Budget Assessment and Financial Feasibility

1. **Grand Total of the Project:** The total projected budget for executing Astewrist across the 18-week COSC 70 semester is **₱11,000.00**, consisting of **₱10,000.00** in direct estimated costs plus a **₱1,000.00 (10%)** contingency reserve. Divided equally across all five BSCS 3-1 team members, the contribution equals **₱2,200.00 per student** (~₱550.00 per month over four active months).
2. **Alignment with Project Scope and Deliverables:** By selecting zero-cost open-source frameworks and production-capable free cloud tiers (Vercel Hobby, Supabase Free Tier, GitHub Free), **100% of software hosting, backend database/RLS, Edge Functions, and CI/CD infrastructure operates at ₱0.00**. Every peso budgeted directly funds tangible academic delivery: uninterrupted developer connectivity, required printed COSC 70 documentation, campus peer usability testing, and an optional BLE hardware reference bench.
3. **Provision for Unexpected Costs:** The dedicated **10% Contingency Fund (₱1,000.00)** safeguards the team against unforeseen overruns—including reprinting revised SRS/Project Plan chapters after faculty panel critique, emergency mobile broadband top-ups during local power or fiber outages, or replacing a damaged microcontroller/haptic module during bench testing. Unspent contingency funds revert pro-rata to team members at semester close.
4. **Student Financial Feasibility & Software-First Deferral Option:** At ₱2,200.00 per member over 18 weeks, the full plan is realistic and self-fundable for state-university BSCS undergraduates without external sponsorship. Moreover, because Astewrist is architected **software-first** (`Phone Vibration`, `Earbuds Chime`, `Web Bluetooth`, and `Simulated BLE Wristband` fulfill 100% of SE I functional objectives), deferring the optional ₱1,850.00 Phase 4 hardware kit to a post-SE I hardware iteration lowers core SE I direct expenses to **₱8,150.00**—yielding a software-only grand total (including 10% contingency of ₱815.00) of **₱8,965.00** (**₱1,793.00 per member**).

---

## References

- Cirillo, F. (2018). *The Pomodoro Technique: The acclaimed time-management system that has transformed how we work*. Currency / Crown Publishing Group.
- Congress of the Philippines. (2012). *Republic Act No. 10173: Data Privacy Act of 2012*. Official Gazette of the Republic of the Philippines. https://www.officialgazette.gov.ph/2012/08/15/republic-act-no-10173/
- Expo. (2026). *Expo SDK 58 and Expo Router Documentation*. Expo / 650 Industries, Inc. https://docs.expo.dev/
- IEEE Computer Society. (1998). *IEEE Std 830-1998: IEEE Recommended Practice for Software Requirements Specifications*. Institute of Electrical and Electronics Engineers. https://doi.org/10.1109/IEEESTD.1998.88286
- IEEE Computer Society. (1998). *IEEE Std 1058-1998: IEEE Standard for Software Project Management Plans*. Institute of Electrical and Electronics Engineers. https://doi.org/10.1109/IEEESTD.1998.88822
- International Organization for Standardization & IEEE. (2018). *ISO/IEC/IEEE 29148:2018 Systems and software engineering — Life cycle processes — Requirements engineering*. ISO.
- Meta Open Source. (2026). *React Native Documentation*. Meta Platforms, Inc. https://reactnative.dev/docs/getting-started
- Nielsen, J. (1994). *Usability engineering*. Morgan Kaufmann Publishers.
- Roediger, H. L., III, & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science*, 17(3), 249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Sommerville, I. (2016). *Software engineering* (10th ed.). Pearson Education.
- Supabase, Inc. (2026). *Supabase Documentation: PostgreSQL Row Level Security, Realtime, Edge Functions, and Storage*. https://supabase.com/docs
- W3C Web Bluetooth Community Group. (2025). *Web Bluetooth Draft Community Group Report*. World Wide Web Consortium. https://webbluetoothcg.github.io/web-bluetooth/
- Weiser, M., & Brown, J. S. (1996). Designing calm technology. *PowerGrid Journal*, 1(1), 75–85.
