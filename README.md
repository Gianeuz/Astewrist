# Astewrist

**Focus on what matters.**

Astewrist is a mobile and web app for computer science students. Set a focus timer, review a lesson, or get an alert when a build finishes. You can use phone vibration, earbud tones, or a simulated wristband without buying hardware.

[Open the live app](https://pabantay.vercel.app) · [Docs](docs/README.md) · [CLI guide](packages/cli/README.md) · [Architecture](docs/memory/ARCHITECTURE.md)

> The live deployment still uses the Pabantay name and domain. This README describes the Astewrist version in this workspace.

## Run locally

Use Node.js 22.22.1 and npm. From the repository root, run the following commands.

```bash
npm install
npm run dev:web
```

Open the URL printed by Expo. For Android or iOS development, run `npm run dev:mobile` instead.

To install **Astewrist Test** on Android without a development server, see the [APK and Expo Update guide](docs/app-updates-and-sync.md). On a configured Linux workstation, `npm run build:android:test` writes the signed test APK to `output/`.

### Try it without an account or wristband

1. Choose **Skip for now** on the welcome screen. Guest activity clears when you sign in or close the app.
2. On **Home**, select **Set up alerts** and choose phone vibration, earbuds, or the simulated band.
3. Open **Start Session**, choose **Deep Work**, enter a session name, and start the timer. Keep the app open for alerts.
4. To explore alerts, open **Settings → Open Demo Mode**. Try a simulated job event and check **Activity Log**.

For an in-app walkthrough, open **Settings → Help & Guides → How to use Astewrist**.

## Session modes

| Mode | What you can do |
| --- | --- |
| Deep Work | Schedule focus blocks, eye breaks, and hydration reminders. |
| Quiz/Exam | Set quiet checkpoints and a submission countdown. |
| Overnight | Plan a power nap, check-ins, and a sleep cutoff. |
| Build | Follow a paired laptop command and receive completion, failure, or missed heartbeat alerts. |

## Study tools

Tap **Reviewer** in the center of the bottom bar to study seven third-year, second-semester subjects. Practice with flashcards, typed recall, matching, and quizzes. Use **Study tools** to revisit missed questions, bookmark material, schedule reviews, and take mock exams.

Select **Reviewer → Build an exam** to mix subjects and lessons, hand-pick questions, use imported notes or write a blank exam. **Try visual problems** generates editable bar charts and weighted graphs. In the preview, edit questions, change their order, set a passing score and choose instant feedback or grading after submission. Set minutes to zero for untimed practice. Select **Save exam** to reuse the paper.

You can flag items and jump between questions. Timers continue while away. Written work uses a self-check against a marking guide. Results show accuracy by format, explanations and a retry for missed items. One unfinished custom exam can resume separately from normal Reviewer practice. Saved exams and attempts are temporary for guests.

Signed-in study progress saves immediately on the current device. [Study synchronization](docs/cross-device-sync-proposal.md) is off by default pending migrations 0008 and 0009 and live device checks. On enabled builds, verified students automatically sync bookmarks, card progress, review schedules, unfinished practice and in-progress custom exams. Check **Settings → Study synchronization** before switching devices. Guests use temporary memory.

Private lecture PDFs require a verified CvSU account, an internet connection and admin approval. In any lesson, select **Request PDF access**. Choose the PDF you want to open. One request covers the entire library. The admin can see the requested filename and the file and time for each PDF delivered after approval. Use **Check status** after approval.

The administrator opens **☰ → PDF access** to approve, deny or revoke access. Denied and revoked requests stay in the list for reconsideration. The function returns dynamically watermarked PDF bytes directly with `Cache-Control: no-store`. Revocation blocks future requests. Previously saved copies remain available.

## Accounts and build alerts

Guest mode works without Supabase credentials. To enable accounts, copy [the environment template](apps/mobile/.env.example) to `apps/mobile/.env` if that file does not already exist. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the configured project, then restart Expo. Keep the local file out of Git.

Sign in with a verified `@cvsu.edu.ph` address. In **Settings**, generate a live six-digit CLI pairing code. From the repository root, replace `CODE` with those digits and run the following commands.

```bash
node packages/cli/astewrist.mjs pair CODE
node packages/cli/astewrist.mjs status
node packages/cli/astewrist.mjs run node --version
```

The last command reports the Node.js version and reports its status to the app. The CLI sends the hostname, executable name, job ID, heartbeats, and exit status. Arguments and terminal output stay on the laptop. Pairing and event delivery still require a network connection.

See the [CLI guide](packages/cli/README.md) for Windows, macOS and Linux terminal instructions and revocation. Automated CLI tests use mocked responses. Live pairing still needs end-to-end verification.

## Wristband and alerts

The app starts with the band disconnected. Web Bluetooth pairing is available for compatible bands, but physical tap, battery, vibration, and stop behavior still need device testing. Native BLE support is pending.

| Alert | Pattern | Rhythm |
| --- | --- | --- |
| Eye break or hydration | `WELLNESS_NUDGE` | `• •` |
| Timer, wake-up, or job update | `TIMER_JOB_WAKEUP` | `• ◦ • ◦ ◦` |
| Job failure | `JOB_CRASH_ERROR` | `! ! !` |
| Find My Wristband | `FIND_WRISTBAND` | `≈≈≈≈≈` |
| Low battery | `LOW_BATTERY` | `• •` |
| Band disconnect or lost heartbeat | `CONNECTION_LOST` | `————` |

## Development

| Directory | Responsibility |
| --- | --- |
| [apps/mobile](apps/mobile) | Expo Router screens, web app, study tools, exam builder, and device services |
| [packages/core](packages/core) | Shared types, session logic, haptic patterns, and English and Filipino translations |
| [packages/ble](packages/ble) | Bluetooth protocol, simulator, and native transport stub |
| [packages/cli](packages/cli) | Laptop pairing, command execution, and job status ([CLI guide](packages/cli/README.md)) |
| [supabase](supabase) | Database migrations (`pabantay_*`) and Edge Functions |
| [commercial](commercial) | 4K 120fps Remotion product commercial pipeline ([commercial guide](commercial/README.md)) |
| [docs](docs/README.md) | [Project memory](docs/memory/), [SE I papers](docs/se1-papers/README.md), [friend-test guide](docs/feedback-form.md), [study synchronization](docs/cross-device-sync-proposal.md), and [UX archive](docs/archive/) |
| [logos](logos) | Final A2 Braces SVG brand masters (`logos/*.svg`) and raster/preview exports (`logos/exports/`) |
| [scripts](scripts) | Local Android test builds, native earbud WAV generation and tester Google Form creation |

Run checks from the workspace root.

```bash
npm test
npm run typecheck
npm run build:web
```

The web export goes to `apps/mobile/dist/`. The Vercel project is named `astewrist`. Existing Supabase objects, login callbacks, and saved data keys retain their Pabantay identifiers for compatibility.


### Background reminders and rollout

Native builds can schedule local session checkpoints and Power Nap wake-ups with notification permission. Quiz/Exam reminders request no sound. On Android, enable Alarms & reminders for precise timing. OS settings can delay or suppress delivery. Keep the web tab visible and set a backup alarm. Remote Build crash push has a registration hook only.

See [the pending rollout steps](docs/memory/INFRA_AND_DEPLOY.md#pending-0008-rollout-local-only-explicit-approval-required) for admin provisioning, function configuration, the minute sweep and study sync.
