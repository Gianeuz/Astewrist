# Pabantay

> *"Pre, pabantay muna."* — **A smarter way to code, stay sharp, and guard your setup.**

Pabantay is a mobile app + wearable haptic wristband (**Pabantay Band**) + BLE gear tag companion (with a lightweight `pabantay` CLI/webhook wrapper) designed specifically for Computer Science students during late-night coding, quiet computer labs, exams, cafes, and hackathons.

## Core Pillars

1. **Smart Session & Job Alerts** — Adaptive escalating wristband vibrations (gentle pulse → stronger pulse → continuous buzz) with hands-free **wristband tap-to-confirm** across four CS modes:
   - **Deep Work:** Pomodoro focus blocks, 20-20-20 eye breaks, and hydration nudges.
   - **Lab / Exam:** 100% silent timed checkpoints and submission countdowns.
   - **Hackathon / Overnight:** Power-nap wake-up + hard sleep-cutoff reminders.
   - **Build / ML Watch:** `pabantay run <cmd>` alerts on finishing, completion, crash/OOM, or lost heartbeat.
2. **Setup & Essentials Guard** — BLE proximity tracking (`Near`, `Drifting`, `Too far`, `Disconnected`) with **Leave-Behind Mode** and high-sensitivity **Nap / Away Mode** for laptops, chargers, USB/SSDs, bags, ID/keys, and custom gear.
3. **Safety Net** — Monitors the protection system itself: wristband disconnects, band/tag/laptop low battery, and stalled SSH/CLI job heartbeats, backed by a filterable **Activity Log** (`All`, `Sessions`, `Jobs`, `Alerts`, `Devices`).

## Monorepo Architecture

```text
pabantay/
├── apps/
│   └── mobile/          # Expo (React Native + Web) companion app with Demo Mode
├── packages/
│   ├── core/            # Pure TS Zod schemas, 6 haptic patterns, EN/FIL i18n & 4 state machines
│   └── ble/             # HardwareTransport interface, SimulatedBleTransport & Phase 4 BLE stub
└── vitest.config.mts    # Monorepo Vitest configuration
```

## Quick Start

```bash
# Install all workspace dependencies
npm install

# Run unit tests (state machines & BLE simulator)
npm test

# Run strict TypeScript typechecks across all workspaces
npm run typecheck

# Launch Pabantay in Web browser (with built-in Pitch / Demo Simulation Mode)
npm run dev:web

# Or launch Expo Dev Server for Android / iOS Expo Go
npm run dev:mobile
```

## Distinct Wristband Haptic Patterns ("Know every buzz")

| Pattern | Event | Glyph |
| :--- | :--- | :--- |
| `WELLNESS_NUDGE` | 20-20-20 eye break / hydration | `• •` |
| `TIMER_JOB_WAKEUP` | Lab checkpoint / nap wake-up / job finishing | `• ◦ • ◦ ◦` |
| `JOB_CRASH_ERROR` | Build error / Python exception / CUDA OOM | `! ! !` |
| `GEAR_GUARD_ALARM` | Gear moved (Nap/Away) or left behind | `≈≈≈≈≈` |
| `LOW_BATTERY` | Band, tag, or laptop `< 20%` | `• •` |
| `CONNECTION_LOST` | Band disconnected or SSH/CLI heartbeat lost | `————` |

## Roadmap

- **Phase 0 & Phase 1 (Implemented):** Monorepo scaffold, tested state machines (`@pabantay/core`), simulated BLE abstraction (`@pabantay/ble`), and complete Expo mobile/web prototype with Light + High-Contrast Dark Mode, EN/FIL toggle, custom Pabantay brand assets, and Pitch/Demo Control Deck.
- **Phase 2 (Implemented):** Cloud Supabase backend (`pabantay_*` schema with strict RLS, 3 deployed Edge Functions: `pabantay-cli-pair`, `pabantay-job-events`, `pabantay-heartbeat-sweep`), plus Auth, persistence, live 6-digit CLI pairing, and Supabase Realtime Broadcast/Postgres Changes wired into the mobile app.
- **Phase 3 (Next):** `pabantay` Node/TS CLI wrapper (`pabantay pair`, `pabantay run <cmd>`, heartbeats & OOM detection).
- **Phase 4 (Hardware Extension):** Expo Dev Build + `react-native-ble-plx` (`RealBleTransport`) for ESP32/nRF52 wristband & BLE gear tags.
