# Astewrist

Astewrist is a study companion for computer science students. Set a focus timer, practice for an exam, or get a quiet alert when a build finishes on your laptop. Choose phone vibration, earbud chimes, or a wristband for reminders.

The app runs on the web, Android, and iOS with Expo and React Native. It supports English and Filipino.

## Run locally

Use Node.js 22.22.1 and npm. From the repository root, run

```bash
npm ci
npm run dev:web
```

Open the URL Expo prints and select **Skip for now**. On **Home**, choose **Quick focus** to start a timer. You can try alerts under **Settings → Alert Output & Wristband** using the simulated band. Guest sessions need no account, backend, or hardware. Guest activity clears on reload, app close, or sign-in.

For mobile development, run `npm run dev:mobile`.

## Session modes

| Mode | Use it to |
| --- | --- |
| Deep Work | Alternate focus blocks and breaks, with optional hydration reminders and background sounds. |
| Quiz/Exam | Track time with silent checkpoints and a submission countdown. |
| Overnight | Schedule a Power Nap wake-up or use Stay Awake check-ins. |
| Build | Follow a paired laptop job and get alerts on completion, failure, or a missed heartbeat. |

Browser alerts depend on tab visibility and device support. Use a backup alarm for important wake-ups. Native notifications require permission. Compatible browsers can connect through Web Bluetooth. Native Bluetooth support is still in development.

## Accounts and study tools

Verified Cavite State University students can request Reviewer access for lessons, quizzes, mock exams, and progress tracking. Lecture PDFs require a separate approval. Study progress stays on the device by default.

**This repository includes sample exercises.** Running `npm ci` sets up sample modules when the Reviewer library is absent. Private course materials and lecture PDFs are excluded. Use your own authorized content before deploying the Reviewer service.

To develop account features, use an isolated Supabase project. Copy [the environment template](apps/mobile/.env.example) to `apps/mobile/.env`, set the project URL and publishable key, and restart Expo. All `EXPO_PUBLIC_` values are visible in the client. Keep server credentials out of the app.

Apply the [migrations](supabase/migrations) in order and configure the [Edge Functions](supabase/functions) for your project. Review the sign-in callback URL and allowed web origins before self-hosting. Admin membership and Reviewer approvals require separate setup.

## Pair a laptop

With a verified account, open **Settings → Connect Laptop CLI** and run the one-time pairing command on your laptop from the repository root. Check the connection and try a short job.

```bash
node packages/cli/astewrist.mjs status
node packages/cli/astewrist.mjs run node --version
```

The CLI reports the hostname, executable name, job ID, heartbeat, and result. Command arguments and terminal output stay on the laptop.

## Repository layout

| Directory | Contents |
| --- | --- |
| [apps/mobile](apps/mobile) | Expo Router screens, study tools, and device services |
| [packages/core](packages/core) | Session logic, schemas, haptic patterns, and translations |
| [packages/ble](packages/ble) | Bluetooth protocol and simulated wristband |
| [packages/cli](packages/cli) | Laptop pairing and job reporting |
| [supabase](supabase) | Database migrations, Edge Functions, and SQL tests |
| [scripts](scripts) | Development setup, UI checks, Android builds, and audio generation |
| [logos](logos) | Brand artwork and app icons |

## Development checks

```bash
npm test && npm run typecheck
npm run check:controls
npm run build:web
```

The web export goes to `apps/mobile/dist/`. The unit tests mock external services. With PostgreSQL server tools installed, run `bash supabase/tests/study-sync.sh` as an unprivileged user to test database access rules in a disposable local database.
