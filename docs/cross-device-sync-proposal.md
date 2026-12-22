# Cross-Device Study Sync — Follow-Up Technical Proposal

> **Status (2026-12-23)** Implemented locally behind `EXPO_PUBLIC_STUDY_SYNC`. The authoritative schema is in `0008_pabantay_hardening.sql`. No live changes. The journal keeps per-device counters alongside local progress. Server acknowledgements and snapshot comparison make retries idempotent. The separate cursor records the last successful sync.

---

## 1. Scope & Non-Goals

### In Scope (Signed-In Verified CvSU Students)
Sync the three highest-value study datasets across a student's phone and laptop/browser:
1. **Bookmarks (`stars`)** — saved flashcard/quiz questions (`"<lessonId>|<question>"`) and pinned lessons (`"lesson:<id>"`).
2. **Missed & Spaced-Review Marks (`marks`)** — per-card `tries`, `right`, `last`, `due`, `interval`, and `level`, so Mistake Bank, lesson mastery, and spaced-review schedules match across devices.
3. **Unfinished Practice (`saved` & `examAttempt`)** — active resumable study session (`Journal.saved`) and custom exam attempt (`Journal.examAttempt`).

### Explicitly Out of Scope for v1 Sync
- Custom imported decks (`custom`) and binary photos (`photo`) — keep local-first until attachment/quota limits are scoped.
- Guest sessions — **guests remain strictly in-memory with zero cloud reads or writes**.
- Modifying or touching any legacy **Pagising** tables (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`) in shared Supabase project `ginpooevqszyhvwvnqct`.

---

## 2. Proposed Database Schema (`pabantay_*` Only)

All new tables use the `pabantay_` prefix, reference `auth.users(id) ON DELETE CASCADE`, and stay strictly isolated from Pagising tables.

### 2.1 `pabantay_study_marks`
Stores per-card spaced-review state and attempt totals.

```sql
CREATE TABLE public.pabantay_study_marks (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_key     text        NOT NULL,
  tries        integer     NOT NULL DEFAULT 0 CHECK (tries >= 0),
  right_count  integer     NOT NULL DEFAULT 0 CHECK (right_count >= 0 AND right_count <= tries),
  last_correct boolean     NOT NULL,
  due_at       timestamptz NOT NULL,
  interval_days integer    NOT NULL DEFAULT 0 CHECK (interval_days >= 0 AND interval_days <= 365),
  level        text        NOT NULL CHECK (level IN ('Hard', 'Medium', 'Easy')),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  client_id    text        NOT NULL,
  PRIMARY KEY (user_id, card_key)
);

CREATE INDEX idx_pabantay_study_marks_user_updated
  ON public.pabantay_study_marks (user_id, updated_at DESC);
```

### 2.2 `pabantay_study_bookmarks`
Stores saved questions and pinned lessons with soft-delete tombstones so offline removals propagate cleanly across devices.

```sql
CREATE TABLE public.pabantay_study_bookmarks (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_key   text        NOT NULL,
  target_type  text        NOT NULL CHECK (target_type IN ('card', 'lesson')),
  deleted_at   timestamptz NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_key)
);

CREATE INDEX idx_pabantay_study_bookmarks_user_updated
  ON public.pabantay_study_bookmarks (user_id, updated_at DESC);
```

### 2.3 `pabantay_study_resume`
Single-slot resumable state per user and slot (`'study'` for `Journal.saved`, `'exam'` for `Journal.examAttempt`).

```sql
CREATE TABLE public.pabantay_study_resume (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot         text        NOT NULL CHECK (slot IN ('study', 'exam')),
  payload_json jsonb       NULL,
  device_label text        NOT NULL DEFAULT '',
  updated_at   timestamptz NOT NULL DEFAULT now(),
  cleared_at   timestamptz NULL,
  PRIMARY KEY (user_id, slot)
);
```

---

## 3. Access Control, RLS, Sign-Out & Guest Isolation

### 3.1 Row-Level Security (RLS) & Auth
- Enable RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`) on all three tables.
- **Per-user ownership policy** (permissive):
  - `SELECT / INSERT / UPDATE / DELETE` allowed ONLY when `(select auth.uid()) = user_id`.
- **Verified CvSU student guardrail** (restrictive, matching `0002_pabantay_cvsu_access.sql`):
  - Extend the existing domain check with a verified `@cvsu.edu.ph` + confirmed-email restrictive policy helper (`AS RESTRICTIVE FOR ALL TO authenticated`) so unverified or non-CvSU accounts on the shared Auth project cannot read or write Astewrist study data.
- **Zero `anon` privileges:** Revoke all grants from `anon` on `pabantay_study_*`.

### 3.2 Strict Guest Isolation
- In `JournalProvider` (`apps/mobile/src/learning/Journal.tsx`), when `uid === null` (guest mode or signed out):
  - Sync engine **never instantiates** and makes **zero Supabase requests**.
  - Study data lives in volatile Zustand memory only (no writes to `AsyncStorage` and no reads from any previous user's storage key).

### 3.3 Clean Sign-Out Reset
On sign-out (`cloudUserId` transitions from `<uid>` to `null`):
1. Cancel any debounced upload timers and detach Realtime/focus sync listeners immediately.
2. Do **not** push post-logout mutations under a stale session token.
3. Reset the in-memory `Journal` store to `empty()`.
4. Keep `AsyncStorage` keys strictly namespaced (`pabantay:study:v1:<uid>`) so another student signing in on a shared browser/device never sees or merges another user's local study cache. Optionally offer a "Clear local study cache on sign-out" toggle for shared lab PCs.

---

## 4. Offline-First Sync & Conflict Resolution Rules

The client remains **local-first**: every quiz answer, bookmark toggle, and resume snapshot writes immediately to Zustand + `AsyncStorage` (`pabantay:study:v1:<uid>`), then enqueues a debounced delta sync when online.

### 4.1 Study Marks (`pabantay_study_marks`)
When both local and remote have a mark for the same `card_key`:
- **Attempt & correct counts (monotonic):**
  - Track pending local deltas (`deltaTries`, `deltaRight`) in an offline outbox queue when disconnected; when merging snapshots without deltas (e.g., initial migration), take `tries = Math.max(local.tries, remote.tries)` and `right = Math.min(tries, Math.max(local.right, remote.right))`.
  - Unique lesson coverage (`attempted`) is derived from distinct `card_key` entries, so syncing retries across devices never inflates unique questions attempted.
- **Spaced-review scheduling (`last`, `due`, `interval`, `level`):**
  - **Last-Write-Wins (LWW) by `updated_at`** (with deterministic tie-breaker favoring `last === false` / earlier `due` so a fresh mistake is never silently dropped).

### 4.2 Bookmarks (`pabantay_study_bookmarks`)
- **Set-union with soft-delete tombstones (LWW per `target_key`):**
  - Adding a bookmark sets `deleted_at = NULL`, `updated_at = now`.
  - Removing a bookmark writes `deleted_at = now`, `updated_at = now` instead of hard-deleting immediately.
  - On merge, for each `target_key`, keep the record with the newer `updated_at`. Two devices bookmarking different lessons offline merge cleanly into the union; removing a bookmark offline stays removed after reconnect.
  - Tombstones older than 30 days can be periodically pruned once clients have synced past the watermark.

### 4.3 Unfinished Practice (`pabantay_study_resume`)
- **Timestamped single-slot resume with explicit conflict prompt:**
  - Clearing a finished quiz/exam writes `payload_json = NULL, cleared_at = now, updated_at = now` so completed attempts don't reappear from another device.
  - If Device A has a local unfinished `saved` (or `examAttempt`) whose `client_id` differs from a newer remote `payload_json` on Device B (both un-cleared):
    - Do **not** silently overwrite the user's in-progress attempt.
    - Present a lightweight banner/modal: **"Unfinished practice found on another device"** with **`Keep this device`** (pushes local) and **`Load newer progress`** (adopts remote).

---

## 5. Non-Destructive Local Migration

When an existing signed-in student upgrades to a sync-enabled build:
1. Read their existing local `AsyncStorage` record at `pabantay:study:v1:<uid>` without altering or deleting it.
2. Fetch remote `pabantay_study_marks`, `pabantay_study_bookmarks`, and `pabantay_study_resume` for `auth.uid()`.
3. Run the deterministic merge functions from Section 4 in memory:
   - Existing local marks without `updated_at` receive `updated_at = Math.max(mark.due - (mark.last ? mark.interval * 86_400_000 : 600_000), 0)` so real historical timestamps are preserved rather than blindly overriding newer remote reviews.
   - Local-only bookmarks are uploaded with `deleted_at = NULL`.
   - Local `saved` / `examAttempt` uploads if remote slot is empty, or triggers the conflict prompt if both devices hold distinct active attempts.
4. Persist the merged result back to `pabantay:study:v1:<uid>` and record `lastSyncedAt` in a separate sync-cursor key (`pabantay:study:sync-meta:v1:<uid>`) so rollback to older app versions still parses `pabantay:study:v1:<uid>` cleanly.

---

## 6. Follow-Up Rollout Checklist (Separate Pass)

- [x] Author SQL migration `supabase/migrations/0008_pabantay_hardening.sql` (strictly `pabantay_study_*` tables + RLS + CvSU restrictive policies; verify zero diff against Pagising tables).
- [x] Add pure merge/conflict unit tests in `apps/mobile/src/learning/syncMerge.test.ts` covering offline marks, bookmark tombstones, resume conflict prompt, guest no-op, and sign-out reset.
- [x] Wire incremental pull/push adapter behind a feature flag in `JournalProvider`, gated strictly on `uid !== null && !guestMode`.
- [ ] Verify end-to-end across two browsers + physical phone (online, airplane-mode reconnect, and account switch) before enabling by default.
