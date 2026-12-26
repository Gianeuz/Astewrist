# Updating Astewrist while keeping data in sync

Astewrist already runs on Expo. Keep the same Supabase project for released web and phone apps. When a student signs in with the same verified CvSU account, each app can read that student's cloud records. Publishing an app update leaves those records in place.

## Choose how students install it

- **Home screen shortcut or web app.** Open [the deployed site](https://pabantay.vercel.app) in Chrome on Android or Safari on iPhone. Use the browser's **Add to Home Screen** or **Install app** option. After a web release on Vercel, reopen or reload while online. This is the quickest way to try the deployed version.
- **Astewrist Test** runs from a locally signed APK. It works without Expo Go or a development server. Install the next local APK over this one to update it.
- **Astewrist with Expo Update** requires a one-time Expo account link and a new build. Compatible JavaScript and asset updates then arrive through Expo. A Vercel deployment alone won't update an APK.

## Install or rebuild the local test APK

Transfer `output/Astewrist-Test-0.1.0.apk` to an Android phone, open it from Files, and tap **Install**. If Android requests permission to install from Files, allow it just for this installation and turn it off afterward. Open **Astewrist Test**. Choose **Skip for now** for a guest walkthrough without cloud writes. Signed-in activity uses the Supabase project configured at build time.

For repeat builds on Linux, install the workspace dependencies, JDK 17 or 21, OpenSSL and the Android SDK with platform 37, Build Tools 37.0.0, NDK and CMake. Set `ANDROID_HOME` if the SDK lives outside `~/Android/Sdk`. Configure the mobile [environment variables](../apps/mobile/.env.example) for login. Run this command at the repository root.

```bash
npm run build:android:test
```

The [build script](../scripts/build-android-test.sh) generates Android in a temporary workspace. Keep its private signing files under `~/.local/share/astewrist/android-test/` (or your XDG data directory) out of Git. Reuse them for subsequent local installs. The separate package `com.pabantay.app.local` keeps the test app independent of `com.pabantay.app`. The apps have separate storage. Local-only work won't follow you into an Expo build.

Local test APKs have over-the-air updates disabled. Study uploads default to off, even if enabled in `.env`. For a migrated **test** backend only, run `EXPO_PUBLIC_STUDY_SYNC=true npm run build:android:test` with the test backend's public settings. Verify both clients before enabling uploads in a release.

## Link Expo and build an update-capable APK

`expo-updates` is installed. [The build profiles](../apps/mobile/eas.json) separate internal preview APKs from production Play Store bundles. The [fingerprint policy](https://docs.expo.dev/eas-update/runtime-versions/) matches updates to compatible native builds. To finish the [one-time Expo setup](https://docs.expo.dev/eas-update/getting-started/), start at the repository root with your Expo account.

```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest update:configure
```

Confirm the Expo owner and project before linking. The current slug is `pabantay`. Check that `extra.eas.projectId` and `updates.url` in [app.json](../apps/mobile/app.json) refer to that same project. Keep the runtime policy set to `fingerprint`. Run Expo commands from [apps/mobile](https://docs.expo.dev/build-reference/build-with-monorepos/).

In the Expo project's **Environment variables**, set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for **preview**. Use the same Supabase project as the web version being tested. Use a test account. A preview channel controls who gets an app update, but writes still reach the configured database. Keep any migration experiments on a separate test database.

Use only the [Supabase publishable key](https://supabase.com/docs/guides/getting-started/api-keys) in the app. Keep row-level security enabled. Repeat the configuration for **production** before release. SDK 58 [reads the selected Expo environment for updates](https://docs.expo.dev/eas/environment-variables/usage/), so values configured only in Vercel or a local `.env` won't carry over.

From `apps/mobile`, build the APK and install it using the link Expo returns. Reuse the existing signing key for an existing app. For a first build, Expo can generate one.

```bash
npx eas-cli@latest build --platform android --profile preview
```

## Test an update

1. Sign in on web and Android with the same test account. Start a named focus session and confirm its activity entry is visible on both. Finish the session before restarting the app.
2. Make a visible text change. Run `npm test && npm run typecheck && npm run build:web` from the repository root.
3. From `apps/mobile`, send the change to preview testers.

```bash
npx eas-cli@latest update --platform android --channel preview --environment preview --message "Test updated text"
```

4. Open the APK online, allow the update to download, then fully close and reopen it. Check for the new text and the earlier activity entry. Create another entry and check that it reaches the web app. [Expo's default update behavior](https://docs.expo.dev/eas-update/download-updates/) lets the current session finish before applying the download on a later launch.

For [native changes](https://docs.expo.dev/eas-update/runtime-versions/) such as adding a Bluetooth module, create a new build with a new runtime version. For an [in-place Android upgrade](https://developer.android.com/google/play/app-updates), keep the same package ID (currently `com.pabantay.app`) and signing key, increase the Android version code and install over the previous version. Keep database changes compatible with older app versions while students update.

## Moving study progress from a browser to a phone

The current release keeps signed-in study data on the device. After an enabled release, verified students can transfer bookmarks, review marks, unfinished practice and an in-progress custom exam. Imported materials and activities using them, saved exam templates, results, planner entries, goals and photos stay local. Guests have temporary data. Running focus timers do not transfer.

1. Reopen the updated site in the original browser profile at its original address. Sign in with the same verified account on both devices.
2. Check **Settings → Study synchronization**. **On this device only** means that build has sync disabled. On enabled builds, uploading starts automatically. Tap **Sync now** and wait for **Synced**. If either device shows **Compare**, review both copies before choosing one.
3. Check the phone’s Home resume card, bookmarks and missed questions. Keep the browser data until supported progress appears on the phone. Clearing browser storage also erases local-only work.

For a test release, start with an isolated database matching Astewrist through 0007. Apply [0008](../supabase/migrations/0008_pabantay_hardening.sql) and [0009](../supabase/migrations/0009_pabantay_study_sync.sql) in order. Create sample progress on the test site with sync off. Enable `EXPO_PUBLIC_STUDY_SYNC=true` on that same test site and the Android preview, then rebuild both. Use the same verified test user. Signup and recovery still link to the production login page. Follow the [device test checklist](cross-device-sync-proposal.md#test-and-release-checklist) and [production approval steps](memory/INFRA_AND_DEPLOY.md#pending-0008-rollout-local-only-explicit-approval-required). Migration 0008 also changes admin access.
