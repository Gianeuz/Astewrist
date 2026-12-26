# Cross-device study synchronization

Implemented locally on December 26, 2026. **Production remains off.** The build flag `EXPO_PUBLIC_STUDY_SYNC=true` enables automatic transfers for verified CvSU students using the same account. Both clients must point to the same migrated Supabase environment. See [moving from browser to phone](app-updates-and-sync.md#moving-study-progress-from-a-browser-to-a-phone).

## What students can expect

| Moves with the account | Stays on the current device |
| --- | --- |
| Built-in card bookmarks and pinned lessons | Imported decks and activities containing imported material |
| Attempt and correct counts, last answer outcome, confidence and next review time | Quiz result history, streaks, daily challenge completion and game scores |
| One unfinished practice activity with its order, answers, draft, matching progress and deadline | Tasks, deadlines, focus goals, running timers, study history and journal profile edits |
| One in-progress custom exam with its questions, options, responses, flags, grading state and deadline | Saved exam templates, photos and files |

A first-use notice explains automatic uploads. In **Settings → Study synchronization**, check the timestamp or tap **Sync now**. Study tools shows a compact status. The activity feed has its own connection indicator. Guests use memory only. Signing out leaves the account's journal on that device and any uploaded records in Supabase.

If a device goes offline, continue studying and reconnect before switching devices. If both devices changed the same unfinished activity, use **Compare**. **Keep this device** sends the local version after checking the cloud copy again. **Load other device** adopts the remote copy, including a completion. **Decide later** keeps both versions available. An open practice screen stops accepting edits after a remote replacement. Resume from the new card. Original timed deadlines still apply.

## Storage and transfer

- `JournalProvider` opens `pabantay:study:v1:<uid>` after student authentication. Existing journals remain readable. `journalStorage.ts` writes progress and its device counters together, serializes saves and uses Web Locks where available to reconcile browser tabs. Local edits remain tracked with the release flag off.
- `syncMerge.ts` takes the maximum historical count when older records overlap. For subsequent answers, per-device counters and server acknowledgements make retries idempotent. The most recent review sets the schedule. Ties favor a mistake and then an earlier due time. Bookmark deletions retain timestamps to prevent a stale client from restoring removed entries.
- Each resume slot keeps its last shared version. One-sided edits transfer automatically. Conflicting changes remain in the per-account journal across restarts. Other records continue syncing. `syncValidation.ts` checks ownership, keys, timestamps, counts and resume payloads. Imported card identifiers stay excluded after deck removal, including bookmark deletions and grouped exam items.
- `studySync.ts` pulls on startup, foregrounding, browser reconnection, channel subscription and manual refresh. It waits 750 ms after an edit, coalesces live notices and polls every minute while active. Temporary failures back off to 30 seconds. A failed save or unresolved choice prevents the last-success timestamp in `pabantay:study:sync-meta:v1:<uid>` from advancing. Logout cancels outstanding requests, timers and subscriptions.
- [0008](../supabase/migrations/0008_pabantay_hardening.sql) creates study tables and RPCs. [0009](../supabase/migrations/0009_pabantay_study_sync.sql) adds a revision to `pabantay_study_snapshot(owner_id)`. `pabantay_study_apply(owner_id, expected, changes)` compares the complete snapshot inside a per-account transaction lock. A stale snapshot returns false and triggers a fresh pull. A successful nonempty batch increments the account revision once.
- Only `pabantay_study_versions` joins the Realtime publication for study sync. Its two fields are the owner ID and revision. Clients listen for owner-filtered inserts and updates, then retrieve data through the snapshot RPC. Verified-owner row-level security protects reads. The write RPC checks the caller and every row, and authenticated clients lack direct write privileges. No study content belongs in telemetry.

## Test and release checklist

Run from the repository root. The SQL script needs PostgreSQL server binaries and an unprivileged user. It creates a disposable local cluster with simulated Auth roles and uses a private Unix socket.

```bash
npm test && npm run typecheck && npm run build:web
bash supabase/tests/study-sync.sh
```

1. Test 0008 and 0009 in order on a separate Supabase test project. Verify provisioned admin access, rejection of anonymous, unverified and cross-account access, and private revision delivery.
2. Build a test website and Android preview with sync enabled. Sign in with the same test student in two browsers and on a physical phone. Begin with saved browser progress. Keep the original browser data until the supported records appear on the second device.
3. Check additions, removals, a failed answer with a ten-minute retry, typed drafts, matching and a timed exam. Target five seconds from the last edit with both clients active and connected. With the live channel disabled, verify refresh on the next one-minute poll.
4. Make independent offline edits, interrupt an upload, restart and reconnect. Verify exact counts, no resurrected completions, both conflict choices and unchanged deadlines. Confirm imported content is absent from RPCs. Sign out during a transfer and test guest mode followed by a different account.
5. Follow the [approved migration sequence](memory/INFRA_AND_DEPLOY.md#pending-0008-rollout-local-only-explicit-approval-required) before any production changes. Release matching web and mobile builds. Watch for elevated RPC errors, retries, long propagation delays or unresolved conflicts. To pause rollout, rebuild and distribute both clients with the flag off. Keep local journals and database rows intact. Already installed builds retain their prior flag until updated.
