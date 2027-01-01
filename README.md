# Astewrist

Astewrist helps computer science students focus, study and follow long-running builds. Start a timer, practice a lesson or get a quiet alert when a laptop job finishes. The same Expo app runs on web, Android and iOS, with English and Filipino controls.

[Setup and release guides](docs/README.md) · [Laptop CLI](packages/cli/README.md) · [Verification and performance](docs/release-checks.md)

## Run the app

Use Node.js 22.22.1 and npm. From the repository root, run

```bash
npm ci
npm run dev:web
```

Open the address printed by Expo and choose **Skip for now**. Guest mode needs no account, backend configuration or wristband. Guest activity clears when you reload, close the app or sign in. Some device preferences persist.

For mobile development, run `npm run dev:mobile`. See the [Android build and update guide](docs/app-updates-and-sync.md) for standalone test installs.

## Try a session

1. On **Home**, choose **Quick focus** or open **Session**, select **Deep Work**, enter a name and start the timer. Try **Pause** and **Resume**.
2. Once approved for **Reviewer**, search for “Big O” and choose **Practice**. Open **Practice & Tools** to build an exam, review mistakes, plan deadlines or import study cards.
3. Under **Settings → Alert Output & Wristband**, choose a phone, earbuds or the simulated band. Preview a pattern and check **Activity** for session events.

For a guided tour, open **Settings → Help & Guides → How to use Astewrist**.

| Session | What to expect |
| --- | --- |
| Deep Work | Focus blocks with optional breaks, hydration reminders and background sounds |
| Quiz/Exam | Quiet checkpoints and a submission countdown |
| Overnight | A Power Nap wake-up or Stay Awake check-ins |
| Build | Completion, failure and missed heartbeat alerts from a paired laptop |

Web alerts depend on browser capabilities and tab visibility. Keep the tab open and use a backup alarm for important wake-ups. Native notifications require permission. Web Bluetooth support depends on the browser and band. Native BLE transport is still a stub.

## Optional accounts and cloud features

For local guest development, leave `apps/mobile/.env` absent. For accounts, start with a separate Supabase test project. Copy [the environment template](apps/mobile/.env.example) to `apps/mobile/.env` if it does not exist, supply your project URL and **publishable** key, then restart Expo. Values prefixed with `EXPO_PUBLIC_` are visible in the built app. Keep server credentials, signing keys and personal data out of this file and Git.

Review [backend setup](docs/README.md#backend-setup) before enabling login. The app uses verified CvSU student accounts. Open **Reviewer** and choose **Request Reviewer access**. After an admin approves lessons, study tools and exams, open a lesson and choose **Request PDF access**. Admins review these requests separately under **Reviewer access** and **PDF access**. An internet connection is required.

Signed-in study progress saves locally. [Cross-device study sync](docs/cross-device-sync-proposal.md) defaults to off. Enabling it requires a configured backend and matching client builds. Imported notes, saved exam templates and planner entries stay local.

### Connect a laptop

With a verified account, open **Settings → Connect Laptop CLI**. Run the full one-time pairing command shown there from the repository root on your laptop. Then try

```bash
node packages/cli/astewrist.mjs status
node packages/cli/astewrist.mjs run node --version
```

The CLI reports the hostname, executable name, job ID, heartbeat and result. Arguments and terminal output stay on the laptop. The command field in the app is a local note. See the [CLI guide](packages/cli/README.md) for Windows, macOS, Linux and revocation.

## Project layout

| Location | Contents |
| --- | --- |
| [apps/mobile/app](apps/mobile/app) | Expo Router screens and tabs |
| [apps/mobile/src](apps/mobile/src) | Components, account state, study journal, exam builder and device services |
| [packages/core](packages/core) | Session logic, data schemas, haptic patterns and translations |
| [packages/ble](packages/ble) | Bluetooth protocol and wristband simulator |
| [packages/cli](packages/cli) | Laptop pairing and job reporting |
| [supabase](supabase) | Database migrations, Edge Functions and isolated SQL tests |
| [scripts](scripts) | Android builds, alert tone generation and feedback form setup |

## Verify changes

```bash
npm test && npm run typecheck
npm run check:controls
npm run build:web
```

The web export goes to `apps/mobile/dist/`. The tests use mocks for external services. With PostgreSQL server tools installed, run `bash supabase/tests/study-sync.sh` as an unprivileged user to exercise migrations and account isolation in a disposable local database.

See [release checks](docs/release-checks.md) for the device checks that still require hardware and the measured startup bottleneck.
