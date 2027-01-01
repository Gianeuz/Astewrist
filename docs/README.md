# Astewrist developer guides

- [Run the app](../README.md#run-the-app) and try guest mode.
- [Pair a laptop](../packages/cli/README.md) to receive job alerts.
- [Install and update the Android app](app-updates-and-sync.md) or use a browser.
- [Test study synchronization](cross-device-sync-proposal.md) and understand which data stays on the device.
- [Set up a feedback form](feedback-form.md) for a small user test.
- [Check a release](release-checks.md) for privacy, broken controls and performance.

## Backend setup

Use an isolated test project for new installations. The app keeps the legacy `pabantay_*` object names for compatibility. The project ID in [config.toml](../supabase/config.toml) is a local development label.

1. Review [migrations](../supabase/migrations) and apply 0001 through 0009 in order to a **fresh** test environment with Supabase Auth, Storage and Realtime. On an existing deployment, verify the applied schema and use only reviewed forward migrations. Never replay historical SQL against a shared project.
2. Enable email confirmation. Before using signup or recovery on another deployment, set the trusted HTTPS login callback in [account.ts](../apps/mobile/src/services/account.ts) and allow that exact URL in Supabase Auth. The current callback uses the original hosted site. Review the default web origin in [http.ts](../supabase/functions/_shared/http.ts) and configure `PABANTAY_ALLOWED_ORIGINS` with exact comma-separated trusted web origins.
3. Fresh installs deny dashboard access until migration 0008 and deliberate provisioning. An authorized operator must add the approved account to `pabantay_admins` and set the server-managed admin role. A verified email and a valid password session are also required. Do not put real account identifiers into migrations.
4. Review the [Edge Functions](../supabase/functions) and their gateway settings before deploying. Keep privileged credentials server-side. On a fresh system, configure the heartbeat sweep separately for unattended Build alerts. Deploy `pabantay-reviewer-library` alongside `pabantay-reviewer-pdf` before releasing the client. Apply migration 0010 before deploying the functions. It preserves existing PDF decisions and starts Reviewer access with no approvals. Students need both approvals for PDF delivery. Keep the function source private because it contains the question bank.
5. Use only the [public client settings](../apps/mobile/.env.example) in Expo. Leave study sync off until the [two-client checks](cross-device-sync-proposal.md#test-and-release-checklist) pass. Keep row-level security enabled.

See [Supabase’s key guide](https://supabase.com/docs/guides/getting-started/api-keys) for client and server key types.
