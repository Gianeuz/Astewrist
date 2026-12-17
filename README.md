# Astewrist

*Kasama mo sa bawat puyat.*

Astewrist is a mobile and web app for computer science students. Set a focus timer, review a lesson, or get an alert when a build finishes. You can use phone vibration, earbud tones, or a simulated wristband without buying hardware.

[Open the live app](https://pabantay.vercel.app) · [CLI guide](packages/cli/README.md) · [Architecture](docs/memory/ARCHITECTURE.md)

> The live deployment still uses the Pabantay name and domain. This README describes the Astewrist version in this workspace.

## Run locally

Use Node.js 22.22.1 and npm. From the repository root, run the following commands.

```bash
npm install
npm run dev:web
```

Open the URL printed by Expo. For Android or iOS development, run `npm run dev:mobile` instead.

### Try it without an account or wristband

1. Choose **Skip for now** on the welcome screen. Guest activity clears when you sign in or close the app.
2. On **Home**, select **Set up alerts** and choose phone vibration, earbuds, or the simulated band.
3. Open **Start Session**, choose **Deep Work**, enter a session name, and start the timer. Keep the app open for alerts.
4. To explore gear alerts, go to **Settings → Open Demo Mode → Load sample tags**. Check **My Gear** for the tags and **Activity Log** for events.

For an in-app walkthrough, open **Settings → Help & Guides → How to use Astewrist**.

## Session modes

| Mode | What you can do |
| --- | --- |
| Deep Work | Schedule focus blocks, eye breaks, and hydration reminders. |
| Quiz/Exam | Set quiet checkpoints and a submission countdown. |
| Overnight | Plan a power nap, check-ins, and a sleep cutoff. |
| Build | Follow a paired laptop command and receive completion, failure, or missed heartbeat alerts. |

## Study tools

Open **Reviewer** from Home or Start Session to study seven third-year, second-semester subjects. Practice with flashcards, typed recall, matching, and quizzes. Use **Study tools** to revisit missed questions, bookmark material, schedule reviews, and take mock exams.

Select **Reviewer → Build an exam** to mix subjects and lessons, hand-pick questions, use imported notes or write a blank exam. **Try visual problems** generates editable bar charts and weighted graphs. In the preview, edit questions, change their order, set a passing score and choose instant feedback or grading after submission. Set minutes to zero for untimed practice. Select **Save exam** to reuse the paper.

You can flag items and jump between questions. Timers continue while away. Written work uses a self-check against a marking guide. Results show accuracy by format, explanations and a retry for missed items. One unfinished custom exam can resume separately from normal Reviewer practice. Saved exams and attempts are temporary for guests.

Signed-in study progress is saved on the current device. Private lecture PDFs require a verified CvSU account, an internet connection and admin approval. In any lesson, select **Request PDF access**. Choose the PDF you want to open. One request covers the entire library. The admin can see the requested filename and the file and time for each link issued after approval. Use **Check status** after approval.

The administrator opens **☰ → PDF access** to approve, deny or revoke access. Denied and revoked requests stay in the list for reconsideration. Revocation prevents new links. Existing links expire after 60 seconds and saved files remain available.

## Accounts and build alerts

Guest mode works without Supabase credentials. To enable accounts, copy [the environment template](apps/mobile/.env.example) to `apps/mobile/.env` if that file does not already exist. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the configured project, then restart Expo. Keep the local file out of Git.

Sign in with a verified `@cvsu.edu.ph` address. In **Settings**, generate a live six-digit CLI pairing code. From the repository root, replace `<code>` with those digits and run the following commands.

```bash
npm exec --offline -- astewrist pair <code>
npm exec --offline -- astewrist status
npm exec --offline -- astewrist run npm test
```

The last command runs the test suite and reports its status to the app. The CLI sends the hostname, executable name, job ID, heartbeats, and exit status. Arguments and terminal output stay on the laptop. The npm flag uses the locally installed CLI. Pairing and event delivery still require a network connection.

See the [CLI guide](packages/cli/README.md) for global installation and revocation. Automated CLI tests use mocked responses. Live pairing still needs end-to-end verification.

## Wristband and gear

The app starts with the band disconnected and no sample gear. Gear proximity and motion are simulated. Web Bluetooth pairing is available for compatible bands, but physical tap, battery, vibration, and stop behavior still need device testing. Native BLE support is pending.

| Alert | Pattern | Rhythm |
| --- | --- | --- |
| Eye break or hydration | `WELLNESS_NUDGE` | `• •` |
| Timer, wake-up, or job update | `TIMER_JOB_WAKEUP` | `• ◦ • ◦ ◦` |
| Job failure | `JOB_CRASH_ERROR` | `! ! !` |
| Gear moved or left behind | `GEAR_GUARD_ALARM` | `≈≈≈≈≈` |
| Low battery | `LOW_BATTERY` | `• •` |
| Band disconnect or lost heartbeat | `CONNECTION_LOST` | `————` |

## Development

| Directory | Responsibility |
| --- | --- |
| [apps/mobile](apps/mobile) | Expo Router screens, web app, study tools, and device services |
| [packages/core](packages/core) | Shared types, session logic, haptic patterns, and English and Filipino translations |
| [packages/ble](packages/ble) | Bluetooth protocol, simulator, and native transport stub |
| [packages/cli](packages/cli) | Laptop pairing, command execution, and job status |
| [supabase](supabase) | Database migrations and Edge Functions |

Run checks from the workspace root.

```bash
npm test
npm run typecheck
npm run build:web
```

The web export goes to `apps/mobile/dist/`. The Vercel project is named `astewrist`. Existing Supabase objects, login callbacks, and saved data keys retain their Pabantay identifiers for compatibility.
