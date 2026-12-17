---
description: Astewrist workspace rules, low-token memory protocol, and non-negotiable project guardrails.
---

# Astewrist — Agent Instructions & Memory Protocol

This file is automatically loaded on every conversation in `/home/gianeuz/Documents/astewrist`. Follow this memory protocol strictly so new conversations stay in sync while minimizing token usage.

## 1. Conversation Startup Protocol (Read First — Low Token Rule)
1. **ALWAYS read `docs/memory/CURRENT_STATE.md` FIRST** before exploring files or running commands.
2. If you need recent conversation context, read only the **top ~60 lines** of `docs/memory/CHAT_LOG.md` (newest entries are at the top).
3. **Progressive Disclosure — DO NOT read every memory file blindly.** Read only the specific topic file(s) needed for the current user request:
   - `docs/memory/PROJECT_SPEC.md` — Product concept, 3 pillars, 4 session modes, 6 haptic patterns, design tokens (`pagising.pdf` lineage), aligned capstone decisions.
   - `docs/memory/ARCHITECTURE.md` — Monorepo tree, `@astewrist/core`, `@astewrist/ble`, `apps/mobile`, BLE GATT UUIDs, state machines, Supabase/CLI contracts.
   - `docs/memory/INFRA_AND_DEPLOY.md` — GitHub, Supabase (`ginpooevqszyhvwvnqct` / `pabantay_*`), Vercel (`pabantay.vercel.app`), scripts, env var names.
   - `docs/memory/ISSUES_AND_FIXES.md` — Past errors, SDK quirks, and resolved blockers (check before debugging Expo/Vitest/TS/Supabase/Vercel issues).

## 2. Continuous Memory Update Protocol (Keep Memory Fresh)
At the end of every meaningful task, decision, bug fix, deployment, or discussion:
1. **Update `docs/memory/CURRENT_STATE.md` in place** (overwrite stale status; keep it compact, under ~90 lines).
2. **Prepend a concise dated entry** (newest at top, 4–8 bullets max) to `docs/memory/CHAT_LOG.md` covering what we discussed, decisions made, files changed, and verification results.
3. **Update topic files ONLY when facts in that domain change** (`PROJECT_SPEC.md`, `ARCHITECTURE.md`, `INFRA_AND_DEPLOY.md`, or `ISSUES_AND_FIXES.md`).
4. **Never duplicate large blocks** across files, and **NEVER write secrets, API keys, passwords, or tokens** into any markdown file.

## 3. Non-Negotiable Project Guardrails
- **Never Auto-Commit or Auto-Push:** Do NOT run `git commit` or `git push` automatically. Always let the user commit and push changes themselves — provide copy-pasteable Git CLI commands (`branch`, `git add`, `git commit -m`, `git push`) whenever changes are ready.
- **Supabase Isolation:** Astewrist shares Supabase project `ginpooevqszyhvwvnqct` with the user's earlier Pagising project. **NEVER touch Pagising tables** (`profiles`, `user_settings`, `wristbands`, `protected_tags`, `saved_places`, `trips`, `safety_logs`). All Astewrist DB objects MUST use the `pabantay_*` prefix.
- **No Committed Secrets:** Never commit `apps/mobile/.env`, `apps/mobile/dist/`, `.expo/`, or any private key/token.
- **Expo Router Path:** Mobile routes live in `apps/mobile/app/` (NOT `apps/mobile/src/app/`).
- **Security Controls:** Do NOT weaken Vercel Deployment Protection, RLS policies, or auth checks unless explicitly requested by the user.
- **Verification Gate:** Run `npm test && npm run typecheck` after code changes, and `npm run build:web` after mobile/web UI changes.
- **Workspace Stack:** npm workspaces (`packages/*`, `apps/*`) on Node `v22.22.1` / Expo SDK 58 / React 19.3 / TypeScript 6.0 / Vitest 5.1.
