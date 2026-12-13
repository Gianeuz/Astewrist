# Pabantay — Known Issues, Quirks & Past Fixes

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
