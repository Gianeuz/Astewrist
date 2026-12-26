# Updating Astewrist while keeping data in sync

Astewrist already runs on Expo. Keep the same Supabase project for released web and phone apps. When a student signs in with the same verified CvSU account, each app can read that student's cloud records. Publishing an app update leaves those records in place.

## Choose how students install it

- **Home screen shortcut or web app.** Open [the deployed site](https://pabantay.vercel.app) in Chrome on Android or Safari on iPhone. Use the browser's **Add to Home Screen** or **Install app** option. After a web release on Vercel, reopen or reload while online. This is the quickest way to try the deployed version.
- **Android app for testers.** Create a signed APK with Expo Build. Use Expo Update for compatible JavaScript and asset changes. A Vercel deployment alone won't update an APK.

## Build an Android preview

These are setup instructions. The repository does not yet have an Expo Update configuration. Start at the repository root with an Expo account. Run the [Expo setup commands](https://docs.expo.dev/eas-update/getting-started/) in the [mobile workspace](https://docs.expo.dev/build-reference/build-with-monorepos/).

```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx expo install expo-updates
npx eas-cli@latest update:configure
```

Link the intended Expo project, or create one if needed. Check that `app.json` has a project ID, update URL and runtime version. In the generated `eas.json`, merge the following [preview settings](https://docs.expo.dev/build-reference/apk/) into `build.preview`. Keep other profiles intact.

```json
{
  "distribution": "internal",
  "channel": "preview",
  "environment": "preview",
  "android": { "buildType": "apk" }
}
```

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

For a test release, first apply [0008](../supabase/migrations/0008_pabantay_hardening.sql) and [0009](../supabase/migrations/0009_pabantay_study_sync.sql) to an isolated test database. Set `EXPO_PUBLIC_STUDY_SYNC=true` for both the test website and Android preview, then rebuild both. Follow the [device test checklist](cross-device-sync-proposal.md#test-and-release-checklist) and [production approval steps](memory/INFRA_AND_DEPLOY.md#pending-0008-rollout-local-only-explicit-approval-required). Migration 0008 also changes admin access.
