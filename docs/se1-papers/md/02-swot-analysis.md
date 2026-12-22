# SWOT ANALYSIS

**Company / Client Name:** Cavite State University — College of Engineering and Information Technology (CEIT), Department of Computer Studies (DCS)  
**Project Title:** Astewrist: A Web- and Mobile-Based Focus, Multi-Channel Haptic Alert, Build Monitoring, and Academic Review Companion System for BSCS Students of Cavite State University  
**Document Code:** COSC70-SWOT-02  
**Course & Section:** COSC 70: Software Engineering I — BSCS 3 - 1 (1st Semester, A.Y. 2026–2027)  
**Instructor:** Prof. Coleen Creus  
**Date of Issue:** September 14, 2026  
**Project Manager:** `[Project Manager — Surname, FirstName M.I.]`  
**Group Members (`Team Astewrist (BSCS 3-1)`):**
- `[Project Manager — Surname, FirstName M.I.]` — Project Manager
- `[System Analyst — Surname, FirstName M.I.]` — System Analyst
- `[Developer 1 — Surname, FirstName M.I.]` — Developer 1 (Frontend / Mobile & Study Tools)
- `[Developer 2 — Surname, FirstName M.I.]` — Developer 2 (Backend / Supabase / CLI / BLE)
- `[Tester / Documenter — Surname, FirstName M.I.]` — Tester / Documenter

---

## I. SWOT Identification

To establish an objective systems-analysis baseline for **Astewrist** within the **Department of Computer Studies (DCS), College of Engineering and Information Technology (CEIT)** at Cavite State University, the team evaluated internal architectural capabilities and constraints alongside external academic, institutional, and technological factors.

| Internal Factors — **STRENGTHS (S)** | Internal Factors — **WEAKNESSES (W)** |
| :--- | :--- |
| **S1. Software-First Multi-Channel Alert Architecture:** Delivers six distinct alert rhythms across *Phone Vibration*, rhythmic *Earbuds Chime* (3 tone styles), *Phone + Earbuds*, *Web Bluetooth*, and a *Simulated BLE Band* via a unified `resolveEffectiveAlertOutput()` router, eliminating mandatory smartwatch purchase while enforcing strictly silent `Quiz/Exam` behavior. | **W1. No Physical BLE Wearable Firmware in SE I Scope:** Native `react-native-ble-plx` transport (`real-ble-transport.ts`) and physical ESP32/nRF52 wristband firmware are scoped to Phase 4, limiting wrist-tap verification during SE I to Web Bluetooth tests and the software simulator. |
| **S2. Unified BSCS Focus & Active-Recall Ecosystem:** Integrates four session modes (*Deep Work*, *Quiz/Exam*, *Overnight* Power Nap / Stay Awake, *Build*) with a curated 7-subject third-year BSCS reviewer (56 lessons, 459 checkpoints, 515 flashcard/quiz prompts, 6 lesson games, Boss Battle, full-text search, and a 10-format custom exam builder) inside one Expo/PWA app. | **W2. Browser & Mobile OS Background Constraints:** Mobile web browsers (particularly iOS Safari and backgrounded Android tabs) restrict `navigator.vibrate()`, Web Bluetooth, and Web Audio when tabs hide or screens lock, necessitating visible-tab warnings and fallback prompts. |
| **S3. Zero-Dependency CLI Build Monitoring & Safety Net:** Connects student laptops to mobile/web alerts via a Node.js 22 CLI wrapper (`astewrist run`) transmitting 15-second heartbeats, completion/crash events, and 45-second `heartbeat_lost` alerts over Supabase Realtime with SHA-256 hashed pairing tokens (`pbt_*`). | **W3. Device-Local Study Journal Storage:** Signed-in study marks, bookmarks, game scores, and custom exams persist locally per device (`AsyncStorage`) rather than syncing cross-device in real time during SE I, while guest mode remains ephemeral in memory. |
| **S4. Institutional Governance, Bilingual UX & Verified Quality:** Enforces verified `@cvsu.edu.ph` authentication, admin-governed 60-second signed links for 61 private lecture PDFs, isolated `pabantay_*` PostgreSQL 17 Row Level Security (RLS), English/Filipino localization, and 126 automated Vitest tests. | **W4. Manual Administrative Onboarding & Content Stewardship:** Per-student admin approval for private lecture PDFs and ongoing updates to the 7-subject curriculum library (61 PDFs, 941 pages) rely on consistent DCS faculty and administrator participation. |

| External Factors — **OPPORTUNITIES (O)** | External Factors — **THREATS (T)** |
| :--- | :--- |
| **O1. High Smartphone & Earbuds Adoption Among BSCS Students:** Nearly all CvSU CEIT computing students already carry smartphones and wired or Bluetooth earbuds during lab coding and review, enabling immediate zero-cost adoption of the installable PWA. | **T1. Browser Vendor Policy & Mobile OS Restrictions:** Evolving iOS Safari and Android Chrome vibration, autoplay, and background-throttling policies can reduce web-based alert reliability compared to native mobile binaries. |
| **O2. Absence of a Dedicated DCS Active-Recall & Build-Alert Tool:** Generic timers and unstructured cloud drives lack BSCS-specific checkpoints, silent exam enforcement, and terminal build-crash alerts, creating clear institutional demand inside DCS. | **T2. Intermittent Campus Wi-Fi & Power Interruptions:** Unstable campus internet or residential power outages can disrupt `@cvsu.edu.ph` cloud sync, Realtime CLI heartbeats, and online-only 60-second signed lecture PDF streaming. |
| **O3. Free-Tier Cloud & Open Web Standards Ecosystem:** Managed Vercel Edge hosting, Supabase free-tier PostgreSQL/Auth/Realtime, and open Web Audio/Vibration/Bluetooth APIs keep hosting and development costs sustainable for student teams. | **T3. Competition from Entrenched Study & Productivity Apps:** Students accustomed to Forest, Anki, Quizlet, Notion, or Messenger chats may hesitate to migrate unless Astewrist provides frictionless onboarding and immediate BSCS-tailored value. |
| **O4. Seamless Phase 4 Hardware & Sync Expansion Path:** The decoupled `HardwareTransport` interface, 4-byte `ASTEWRIST_BLE_GATT` spec, and documented cross-device sync proposal support smooth SE II / capstone extension without core re-architecture. | **T4. Copyright Compliance & Academic Integrity Risks:** Uncontrolled redistribution of faculty-authored lecture PDFs or disruptive phone use during proctored lab exams could invite departmental restrictions unless strict silent modes and audited PDF controls are enforced. |

> **Namespace Isolation Note:** The official system brand is **Astewrist** (*"Focus on what matters."*). Live PostgreSQL tables (`pabantay_*`), Edge Functions (`pabantay-*`), and the production URL (`https://pabantay.vercel.app`) intentionally preserve the `pabantay` namespace prefix to maintain strict database isolation inside the shared Supabase project.

---

## II. SWOT Strategies (TOWS Cross-Impact Matrix)

| Internal Factors | External Opportunities (**O1–O4**) | External Threats (**T1–T4**) |
| :--- | :--- | :--- |
| **Own Strengths**<br>• **S1:** Software-first multi-channel alerts<br>• **S2:** Unified BSCS focus & review hub<br>• **S3:** Node 22 CLI build & safety-net monitor<br>• **S4:** CvSU auth, admin PDF control & 126 tests | **SO Strategies (Maxi-Maxi)**<br>1. **Zero-Hardware Campus Rollout (S1 + O1):** Position Astewrist as an installable PWA defaulting to Phone Vibration and Earbuds Chime so BSCS students adopt escalating alerts immediately without buying wearables.<br>2. **Unified Lab-to-Review Companion (S2 + O2):** Deploy the 7-subject BSCS reviewer, 6 games, custom exam builder, and silent `Quiz/Exam` mode as DCS's cohesive alternative to scattered folders and generic timers.<br>3. **Zero-Cost Cloud CLI Telemetry (S3 + O3):** Operate `astewrist run` over Vercel Edge and Supabase free-tier Realtime channels to deliver reliable ML/build crash alerts within a student budget.<br>4. **Standards-Ready SE II Pathway (S4 + O4):** Leverage the tested `HardwareTransport` and 4-byte GATT contract to add physical ESP32/nRF52 wristbands in Phase 4 without rewriting core state machines. | **ST Strategies (Maxi-Mini)**<br>1. **Honest Fallback & Silent-Exam Enforcement (S1 + T1, T4):** Use `resolveEffectiveAlertOutput()` to detect unsupported browser vibration or hidden tabs honestly and strictly block audio during `Quiz/Exam` sessions.<br>2. **Offline App Shell & Heartbeat Watchdogs (S2, S3 + T2):** Cache bundled study decks via the generated PWA service worker so review continues during campus Wi-Fi outages while the 45-second `heartbeat_lost` alert flags dropped laptop links.<br>3. **BSCS-Specific Differentiation (S2, S4 + T3):** Differentiate from generic apps through verified BSCS course mapping, honest mastery vs. coverage metrics, bilingual EN/FIL UI, and zero-friction guest exploration.<br>4. **Audited PDF Governance (S4 + T4):** Enforce `@cvsu.edu.ph` verification, one-time per-student admin approval, 60-second signed links, watermark notices, and link audit trails (`pabantay_pdf_links`). |
| **Own Weaknesses**<br>• **W1:** Physical BLE firmware deferred to Phase 4<br>• **W2:** Browser background & vibration limits<br>• **W3:** Device-local study journal persistence<br>• **W4:** Manual PDF approval & catalog upkeep | **WO Strategies (Mini-Maxi)**<br>1. **Simulator & Web Bluetooth Validation Bridge (W1 + O1, O4):** Use `SimulatedBleTransport` (Demo Control Deck) and optional Web Bluetooth pairing to test and demonstrate all 6 GATT patterns and tap-to-confirm flows prior to Phase 4 hardware.<br>2. **Installable PWA & Native Expo Path (W2 + O1, O3):** Provide guided *Add to Home Screen* installation alongside Expo native builds utilizing `expo-audio` ducking cues and native haptics to overcome browser restrictions.<br>3. **Staged Cross-Device Sync Roadmap (W3 + O3, O4):** Keep fast offline-first local storage in SE I while executing the documented `pabantay_study_*` Supabase sync tables in the next release.<br>4. **Single-Approval Admin Queue (W4 + O2):** Utilize the `/admin` dashboard RPC so one faculty/admin approval unlocks all 61 PDFs per verified student, keeping moderation overhead minimal. | **WT Strategies (Mini-Mini)**<br>1. **Transparent Scope & Channel Expectations (W1 + T1, T3):** Frame physical BLE hardware clearly as optional/Phase 4 and lead onboarding with Phone Vibration and Earbuds Chime to prevent unmet hardware expectations.<br>2. **Pre-Session Capability Checks & Tab Notices (W2 + T1, T2):** Expose inline *Test vibration*, *Preview Sound*, and visible-tab notices paired with local countdowns so throttling or Wi-Fi drops do not cause silent failures.<br>3. **Non-Destructive Local Storage & TXT/TSV Import (W3 + T2, T3):** Persist signed-in journals safely per account with resumable snapshots and custom TXT/TSV imports so students keep their study sets regardless of connectivity.<br>4. **Co-Governed DCS Content & Revocation Policy (W4 + T4):** Pair semesterly DCS catalog verification with instant admin PDF revocation to sustain content accuracy and copyright compliance. |

---

## III. Problem Identification

Based on the SWOT assessment of BSCS study, laboratory, and software-development workflows at Cavite State University — CEIT, eight core operational problems were identified and assigned locked reference codes (`A` through `H`):

| Code | Identified Problem Statement |
| :---: | :--- |
| **A** | Fragmented study, focus timer, and build-monitoring workflow across disconnected apps |
| **B** | Frequent context switching and mobile distractions during deep coding or exam review |
| **C** | Unnoticed long-running code builds, ML training completions, or crashes during away/overnight hours |
| **D** | Disruptive audio alarms unsuitable for silent computer laboratory exams and libraries |
| **E** | Scattered, unorganized BSCS lecture PDFs and lack of structured active-recall practice tools |
| **F** | Misleading self-assessment of study mastery (confusing viewing material with actual quiz accuracy) |
| **G** | Cost barrier and hardware unavailability of dedicated study/haptic wearables for students |
| **H** | Cognitive fatigue, missed breaks, and unreliable overnight power-nap wake-ups |

---

## IV. Problem Stratification

Figure 1 stratifies Problems **A** through **H** into three causal tiers—**Root Causes** (`A`, `G`), **Intermediate Causes** (`B`, `C`, `E`), and **Downstream Effects** (`D`, `F`, `H`)—to isolate high-leverage root issues rather than treating surface symptoms in isolation.

![Figure 1. Problem Stratification — Cause-and-Effect Directed Graph](../diagrams/01-problem-stratification.png)  
*Figure 1. Problem Stratification — Cause-and-Effect Directed Graph mapping Root Causes (A, G) through Intermediate Causes (B, C, E) to Downstream Effects (D, F, H).*

### Causal Chain Analysis

- **`A → B → F` (Workflow Fragmentation → Context Switching → Misleading Study Mastery):** Because focus timers, review notes, and build trackers reside in separate disconnected tools (**A**), students switch constantly across tabs and notifications (**B**), fragmenting concentration and producing superficial familiarity rather than verified recall accuracy (**F**).
- **`A → E → F` (Workflow Fragmentation → Scattered PDFs & Weak Recall → Misleading Study Mastery):** In the absence of an integrated academic workspace (**A**), 61+ BSCS lecture PDFs remain scattered across drives and group chats without checkpoints or spaced quizzes (**E**), causing students to mistake passive slide reading for true exam mastery (**F**).
- **`G → D` (Wearable Cost Barrier → Direct Impact on Silent-Lab Disruptions):** Because dedicated haptic smartwatches are unaffordable for most undergraduates (**G**), students fall back to audible phone ringtones or speaker alarms that disrupt quiet CEIT computer laboratories, libraries, and proctored exam rooms (**D**).
- **`G → C → H` (Wearable Cost Barrier → Unnoticed Builds/Crashes → Fatigue & Unreliable Overnight Naps):** Without accessible wrist-level or escalating personal alert channels (**G**), students miss long-running build completions, ML training terminations, or out-of-memory crashes while away or resting (**C**), intensifying cognitive fatigue, skipped wellness breaks, and unreliable overnight power-nap wake-ups (**H**).

---

## V. Problem Prioritization

The five high-leverage root and primary operational problems (**A**, **E**, **D**, **C**, and **G**) were evaluated using five standard COSC 70 prioritization criteria rated on an integer scale from **`0 = Lowest`** to **`10 = Highest`** (maximum composite score = **50**):

1. **Urgency** — Immediacy of disruption to BSCS student coursework, exams, and programming builds.
2. **Impact on productivity and quality** — Expected improvement in learning accuracy, focus continuity, and coding reliability once solved.
3. **Familiarity of members** — Degree of domain insight and firsthand experience held by Team Astewrist members.
4. **Solvability** — Technical feasibility of resolving the issue via software-first web, mobile, cloud, and CLI engineering.
5. **Implementability** — Practical feasibility of implementing, testing, and deploying the solution within the COSC 70 semester schedule and student budget.

| Problem Code & Description | Urgency (0–10) | Impact on Productivity & Quality (0–10) | Familiarity of Members (0–10) | Solvability (0–10) | Implementability (0–10) | Total Score (Max 50) | Rank |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A.** Fragmented study, focus timer, and build-monitoring workflow across disconnected apps | 9 | 10 | 9 | 9 | 8 | **45** | **1** |
| **E.** Scattered, unorganized BSCS lecture PDFs and lack of structured active-recall practice tools | 8 | 9 | 10 | 8 | 8 | **43** | **2** |
| **D.** Disruptive audio alarms unsuitable for silent computer laboratory exams and libraries | 8 | 8 | 8 | 9 | 8 | **41** | **3** |
| **C.** Unnoticed long-running code builds, ML training completions, or crashes during away/overnight hours | 8 | 8 | 8 | 8 | 7 | **39** | **4** |
| **G.** Cost barrier and hardware unavailability of dedicated study/haptic wearables for students | 7 | 8 | 7 | 7 | 7 | **36** | **5** |

**Prioritization Decision:** **Problem A** (*Fragmented study, focus timer, and build-monitoring workflow across disconnected apps*) scored highest at **45 / 50 (Rank 1)**. Addressing Problem A establishes the unified companion platform required to simultaneously solve Ranks 2 through 5—centralizing BSCS active recall (**E**), enforcing silent and multi-channel alerts (**D**), bridging laptop CLI build telemetry (**C**), and delivering software-first accessibility without mandatory smartwatch hardware (**G**).

---

## VI. Fishbone Analysis

To decompose the underlying causes of the **Rank 1 Priority Problem (Problem A)**, the team constructed an Ishikawa (Fishbone) root-cause diagram spanning five analytical categories: **People**, **Process**, **Materials**, **Machine / Technology**, and **Management**.

![Figure 2. Ishikawa (Fishbone) Root-Cause Analysis Diagram for Rank 1 Priority Problem A](../diagrams/02-fishbone-ishikawa.png)  
*Figure 2. Ishikawa (Fishbone) Root-Cause Analysis Diagram detailing the five contributing cause categories of Rank 1 Priority Problem A.*

| Category | Possible Causes |
| :--- | :--- |
| **People** | Heavy CS multitasking load; Over-reliance on manual timers; Low awareness of spaced recall; Habitual phone checking. |
| **Process** | Separate apps for focus, review & CLI; No unified exam-silent protocol; Unstructured lecture review habits; Ad-hoc overnight cramming routines. |
| **Materials** | 61+ scattered lecture PDFs across 7 subjects; Unindexed slide decks without checkpoints; Static notes lacking active quizzes. |
| **Machine / Technology** | Hardware cost of commercial smartwatches; No laptop-to-wrist build alert bridge; Browser background timer & audio limits; Siloed desktop vs. mobile tools. |
| **Management** | No centralized DCS digital review portal; Manual PDF sharing without access logs; Lack of guided study pacing standards. |

**Root-Cause Synthesis:** Problem A stems from compounding behavioral, procedural, content, technical, and governance gaps rather than any single isolated defect. Consequently, **Astewrist** is engineered to address all five dimensions concurrently—combining disciplined session modes and multi-channel cues (*People / Process*), 56 structured lessons and active-recall tools (*Materials*), cross-platform Expo/PWA + Node 22 CLI + simulated/Web Bluetooth transport (*Machine / Technology*), and `@cvsu.edu.ph` authentication with admin-audited lecture PDF governance (*Management*).

---

## Evaluation

| Deliverables | Assigned To | Date Assigned | Date Due | Date Submitted | Remarks |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **SWOT Identification** | `[Project Manager — Surname, FirstName M.I.]` *(PM)* | September 07, 2026 | September 14, 2026 | September 14, 2026 | Completed; 4 specific entries validated per quadrant and mapped into TOWS strategies. |
| **Problem Identification** | `[System Analyst — Surname, FirstName M.I.]` *(SA)* | September 07, 2026 | September 14, 2026 | September 14, 2026 | Completed; 8 BSCS operational pain points locked cleanly as Problem Codes A–H. |
| **Problem Stratification** | `[Developer 1 — Surname, FirstName M.I.]` *(Dev 1)* | September 07, 2026 | September 14, 2026 | September 14, 2026 | Completed; cause-and-effect directed graph and 4 causal chains verified against Codes A–H. |
| **Problem Prioritization** | `[Developer 2 — Surname, FirstName M.I.]` *(Dev 2)* | September 07, 2026 | September 14, 2026 | September 14, 2026 | Completed; 5 criteria scored (0–10 scale) confirming Problem A (45/50) as Rank 1 priority. |
| **Fishbone Analysis** | `[Tester / Documenter — Surname, FirstName M.I.]` *(QA / Doc)* | September 07, 2026 | September 14, 2026 | September 14, 2026 | Completed; 5-category Ishikawa diagram and summary table verified for Rank 1 Problem A. |

### Sign-Off

| Prepared & Reviewed By (Project Manager) | Submitted To (Course Instructor) |
| :---: | :---: |
| ______________________________<br>**`[Project Manager — Surname, FirstName M.I.]`**<br>*Project Manager — Team Astewrist (BSCS 3-1)* | ______________________________<br>**Prof. Coleen Creus**<br>*Instructor, COSC 70: Software Engineering I* |

**Project Members:**
- `[System Analyst — Surname, FirstName M.I.]` — *System Analyst*
- `[Developer 1 — Surname, FirstName M.I.]` — *Developer 1 (Frontend / Mobile & Study Tools)*
- `[Developer 2 — Surname, FirstName M.I.]` — *Developer 2 (Backend / Supabase / CLI / BLE)*
- `[Tester / Documenter — Surname, FirstName M.I.]` — *Tester / Documenter*
