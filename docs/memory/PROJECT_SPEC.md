# Pabantay — Product Specification & UX Guidelines

> Read this file when building features, copy, UI components, or demo scenarios.

## Brand Identity
- **Name:** **Pabantay** (inspired by *"Pre, pabantay muna."* — a reliable digital seatmate for CS students).
- **Tagline:** *"A smarter way to code, stay sharp, and guard your setup."*
- **Target Context:** CS student capstone/thesis interactive prototype expandable to physical ESP32/nRF52 BLE hardware.
- **Brand Assets:** Stored in `logos/` and copied to `apps/mobile/assets/` (`pabantay_app_icon.png`, `pabantay_main_logo.png`, `pabantay_dark.png`, `pabantay_horizontal.png`, `icon.png`, `favicon.png`).

## 3 Core Pillars
1. **Smart Session & Job Alerts**
   - Escalating wrist vibrations (**gentle pulse → stronger pulse → continuous buzz**) with **wristband tap-to-confirm** (`"I'm awake"`, `"Break taken"`, `"Checking error"`).
   - **4 Session Modes:**
     - `Deep Work` — Pomodoro focus blocks, 20-20-20 eye breaks, hydration nudges.
     - `Lab / Exam` — Silent timed checkpoints & submission countdowns for quiet labs/exams.
     - `Hackathon / Overnight` — Power-nap wake-up + hard sleep-cutoff reminders.
     - `Build / ML Watch` — CLI/webhook hook (`pabantay run python train.py`) alerting on finishing, completion, or crash/OOM.
2. **Setup & Essentials Guard**
   - BLE gear presets: `Laptop`, `Charger`, `USB/SSD`, `Bag`, `ID/Keys`, plus `Custom` (e.g., Tumbler, HDMI Dongle, Arduino Kit).
   - Proximity states: `Near`, `Drifting`, `Too far`, `Disconnected` (with battery % + last-seen time/location).
   - **2 Guard Modes:**
     - `Leave-Behind Mode` — Alerts when walking away from a desk/lab leaving gear behind.
     - `Nap / Away Mode` — High-sensitivity anti-theft alarm if laptop/bag moves while napping or stepping away.
3. **Safety Net (Device + Run Reliability)**
   - Monitors wristband disconnects, low band/tag/laptop battery (`<20%`), and lost CLI/SSH job heartbeats (`>45s`).
   - Chronological, filterable **Activity Log** (`All`, `Sessions`, `Jobs`, `Alerts`, `Devices`).

## 6 Distinct Haptic Patterns ("Know every buzz")
| Pattern ID | Purpose | Feel |
| :--- | :--- | :--- |
| `WELLNESS_NUDGE` | Focus / eye / hydration nudge | Gentle double tap |
| `TIMER_JOB_WAKEUP` | Timer / job finishing / wake-up | Slow pulses building faster & stronger |
| `JOB_CRASH_ERROR` | Build / training crash or OOM | Sharp triple pulse |
| `GEAR_GUARD_ALARM` | Gear moved / left behind | Rapid, continuous buzzing |
| `LOW_BATTERY` | Band, tag, or laptop low battery | Two short buzzes |
| `CONNECTION_LOST` | Band disconnect or laptop heartbeat lost | One long buzz |

## UX & Design System (Evolved from `pagising.pdf`)
- **Palette (`apps/mobile/src/theme/tokens.ts`):** Ocean Teal `#1C6387` (primary), Ocean Teal Dark `#144B67`, Steel Blue `#6F9DB4`, Butter Yellow `#FEEE95`, Warm Peach `#F9C397`, Amber Orange `#FE9E38`.
- **Modes:** Light Mode + High-Contrast CS Dark Mode (late-night coding friendly).
- **Languages:** EN / FIL runtime toggle (`packages/core/src/i18n/translations.ts`).
- **Typography & Spacing:** `Work Sans` (400/600/700/800) + `JetBrains Mono` (code/GATT/CLI), 8px spacing rhythm, 15px button radius, 21px card radius, ≥44px touch targets.
- **Accessibility:** Status pills always pair **icon + label + color** (never color alone).
- **Navigation:** 5-screen Onboarding → 5-Tab Bar (`Home` | `Start Session` | `My Gear` | `Activity Log` | `Settings`).
- **Pitch / Demo Mode:** Built-in **Demo Control Deck** (`DemoControlDeck.tsx`) triggers wristband taps, escalating alerts, tag drift/motion, disconnects, and simulated CLI job events without physical hardware.
