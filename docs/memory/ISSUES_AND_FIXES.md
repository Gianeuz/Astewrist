# Astewrist — Known Issues, Quirks & Past Fixes

> Check this file before debugging Expo, TypeScript, Vitest, Supabase, Git, or browser issues so we never repeat solved problems.

## Tooling & Build Fixes
1. **`npm install` Socket Timeouts (`ERR_SOCKET_TIMEOUT`):**
   - If registry fetches time out on this machine, rerun with:
     `npm install --fetch-retries=5 --fetch-retry-mintimeout=15000 --fetch-retry-maxtimeout=60000 --maxsockets=6`
2. **TypeScript `TS6059` across Workspace Packages:**
   - Because workspace packages import TS source directly (`../core/src/`), do NOT set `"rootDir": "src"` in workspace `tsconfig.json` files (e.g., `packages/ble/tsconfig.json`).
3. **Vitest ESM Loader Warning:**
   - Always keep root Vitest config as `vitest.config.mts` (not `.ts`).
4. **Expo SDK 58 `tabBarIcon` `ColorValue` Strict Type Error (`TS2322`):**
   - Passing `tabBarIcon`'s `color` directly to `<Ionicons color={color} />` fails strict TS because `ColorValue` can be `null`. Compute explicit hex string colors instead: `color={focused ? theme.colors.primary : theme.colors.textMuted}`.
5. **Expo Template `apps/mobile/AGENTS.md` Route Path Mismatch:**
   - Default Expo template mentions `src/app/`, but Pabantay uses `apps/mobile/app/`. Fixed in `apps/mobile/AGENTS.md`.

## Supabase & Backend Notes
6. **Supabase Free-Tier 2-Project Limit:**
   - Account already has 2 projects (`vfspjuqymfbagesjxjmc` and `ginpooevqszyhvwvnqct`). Never attempt `create_project`; always target `ginpooevqszyhvwvnqct` with `pabantay_*` prefixes.
7. **Pre-existing Supabase Advisor Lint (`public.rls_auto_enable()`):**
   - `SECURITY DEFINER` lint warnings (`0028`/`0029`) on `public.rls_auto_enable()` are pre-existing from Pagising/Supabase setup — not caused by Pabantay. All `pabantay_*` tables/policies/indexes have 0 warnings.

## Browser & Verification Environment
8. **Chrome DevTools Browser Subagent Blocked on Host:**
   - Browser subagent failed with `ECONNREFUSED 127.0.0.1:9222` / missing `/home/gianeuz/.config/google-chrome/DevToolsActivePort` because Chrome remote debugging is not enabled on the host. Verify web builds with `npm run build:web` + `npm test` + `npm run typecheck` unless the user enables Chrome debugging port `9222`.

## Mixed light and dark controls during theme changes (2026-12-16)
- Web buttons transitioned background colors for 120ms and React Native Web switches animated for 100ms. The old HTML can remain in open tabs. Keep transition rules in `apps/mobile/src/theme/controls.css` imported by the root layout, scoped under #root to override old HTML rules. Verify on the next animation frame after a toggle.

## Android browser vibration (2026-12-16)
- Browser acceptance cannot confirm physical feedback. Check the 600ms test in an unlocked, visible tab, Android vibration settings and Silent/DND modes. Repeating alerts resume on visibility change until stopped. One-shot previews never replay on return.

## Phantom band and SSH alerts (2026-12-17)
- The store and simulated transport started connected with fake readings. A running sample job timed out after 45 seconds. Initialize from the disconnected transport and idle session. Keep sample tags opt-in and ignore legacy sample IDs on cloud hydration.

## Blank scene on first tab visit
Expo Router web can render an empty scene before the tab bundle arrives. The tab navigator sets sceneStyle and wraps its children in TabLoading. Call useTabReady() at the top of each new tab screen to remove the skeleton on mount.

### Settings switches over Home during theme changes (2026-12-20)
Chrome can draw named transition layers outside an inactive tab’s opacity. Scope switch layers to the visible tab and exclude hidden tab glyphs in controls.css. Visit Settings, return Home and inspect both directions midway through the fade.

### Theme switch obscured during web crossfade
The outgoing page snapshot covered the thumb slide. In controls.css give the switch its own view transition, hide the old image and show the new one without fading. Verify mid-transition pixels in both directions, since DOM coordinates alone still show movement under an opaque snapshot.

### Reviewer last subject hidden by the dock (2026-12-20)
Inline content padding overrode the web dock clearance. Use StyleSheet.create for tab scroll content so controls.css can apply bottom padding with the safe area.

### Timer expiry and duplicate session history (2026-12-23)
Unmounting the mini timer moved the quiz by 52 px. Keep the activity’s row mounted through acknowledgement and push Summary for the matching run. The former Summary handler dispatched END_SESSION, adding a second activity entry and dismissing pending alerts. Terminal runs now ignore early end and remain terminal on late job alerts.

### Account re-entry and laptop revocation (2026-12-27)
An ID-only comparison let old responses reach a later login with the same ID. The cloud slice invalidates callbacks across auth changes and unmounts. A filtered token update can affect no rows without a database error. Require the affected ID and retain the host on failure. See cloudAuth.test.ts, laptopPairing.test.ts and cloudPrivacy.test.ts.
