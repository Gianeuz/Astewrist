# Astewrist Documentation

Central index for project memory, active design specs, tester guides, and archived UX deliverables.

## Memory Bank (`docs/memory/`)

Maintained per [AGENTS.md](../AGENTS.md) so every engineering session starts with low-token, up-to-date context:

| File | Purpose |
| --- | --- |
| [CURRENT_STATE.md](memory/CURRENT_STATE.md) | **Read first** — concise snapshot of live state, roadmap progress, active next steps, and quick commands |
| [CHAT_LOG.md](memory/CHAT_LOG.md) | Reverse-chronological log of recent decisions, changes, and verification results (read top ~60 lines) |
| [PROJECT_SPEC.md](memory/PROJECT_SPEC.md) | Product spec, brand identity (A2 Braces), 3 pillars, 4 session modes, 6 haptic patterns, and UX guidelines |
| [ARCHITECTURE.md](memory/ARCHITECTURE.md) | Monorepo map, `@astewrist/core`, `@astewrist/ble`, `@astewrist/cli`, `apps/mobile`, GATT UUIDs, and Supabase contracts |
| [INFRA_AND_DEPLOY.md](memory/INFRA_AND_DEPLOY.md) | GitHub, Supabase (`pabantay_*` isolation), Vercel (`pabantay.vercel.app`), env var names, and deploy notes |
| [ISSUES_AND_FIXES.md](memory/ISSUES_AND_FIXES.md) | Known SDK, TypeScript, Vitest, Expo, Supabase, and browser quirks with proven fixes |

## Active Specs & Guides

| Document | Purpose |
| --- | --- |
| [se1-papers/README.md](se1-papers/README.md) | COSC 70 Software Engineering I documentation suite: 5 papers (Title Proposal, SWOT, Tech Doc, Project Plan, SRS; 79 US Letter PDF pages + editable `.docx`) and 14 diagrams |
| [app-updates-and-sync.md](app-updates-and-sync.md) | Install the web app, build an Android preview, test an update and check which data moves between devices |
| [cross-device-sync-proposal.md](cross-device-sync-proposal.md) | Study synchronization coverage, conflict choices, database contracts and release checks |
| [feedback-form.md](feedback-form.md) | Friend-test instructions and 54-question Google Form setup paired with [scripts/create-feedback-form.gs](../scripts/create-feedback-form.gs) |

## Archive (`docs/archive/`)

Completed deliverables kept for capstone reference:

| Artifact | Purpose |
| --- | --- |
| [Astewrist-UX-Review.pdf](archive/Astewrist-UX-Review.pdf) | 9-page pre-redesign student UX walkthrough and review PDF (PR #22) |
| [ux-improvement-prompt.md](archive/ux-improvement-prompt.md) | Implementation & performance-optimization prompt derived from the UX review (executed in PR #23) |
| [astewrist-ux-verification.html](archive/astewrist-ux-verification.html) | Before-and-after screenshots and checks for Quick focus, Reviewer practice, and session completion |

## Related Guides Outside `docs/`

- [Repository README](../README.md) — Setup, features, and workspace directory map
- [CLI Guide](../packages/cli/README.md) — Laptop pairing, `run`/`status` usage, and Windows/macOS/Linux setup
- [Commercial Pipeline](../commercial/README.md) — 4K 120fps Remotion film captures, narration, score, and render commands
