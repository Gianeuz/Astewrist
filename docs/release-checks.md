# Release checks

## Before sharing code

- Review the staged filenames and diff, author email, Git history, releases, workflow logs and attached files. Ignoring a file does not remove earlier copies. [GitHub explains the implications of making a repository public](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).
- Keep private documents, local settings, signing material, service credentials, pairing configurations and user exports out of the repository. Scan both the source tree and history. Revoke or rotate any exposed credential first. Follow [GitHub’s removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) if a private value reached history.
- Run the [workspace checks](../README.md#verify-changes) from a clean checkout with no environment file. Verify that **Skip for now** works and account-only actions explain when login is unavailable.
- Review the [backend settings](README.md#backend-setup) before connecting another deployment. Test account changes and access revocation against isolated data.

## What the automated checks cover

`npm run check:controls` parses the app’s TypeScript and JSX. It checks for missing control handlers, simple empty handlers, missing text input labels and unknown literal route paths. A component inside a loop counts once. This is a source check. Dynamic routes, disabled states, visible feedback and device actions still need interaction tests.

`npm test` exercises session and alert logic, exams, the study journal, Bluetooth, CLI reporting, account changes and Edge Functions with local fixtures. In particular, sign out while requests are pending, then sign in again with the same account. Old logs, laptop entries and realtime callbacks must stay detached. A failed laptop revocation must leave the laptop visible. Command arguments must never appear in new cloud session records.

`bash supabase/tests/study-sync.sh` starts a disposable PostgreSQL cluster with simulated Auth and Storage, runs the migration sequence and checks access controls and racing edits. It does not connect to a hosted project.

## Web performance baseline

On December 27, 2026, the slowest measured guest flow was **cold launch**. A local gzip server served a production web export to headless Chrome 159 at 390 × 844. The measurements below are medians of five fresh browser contexts per motion setting. They exclude real network latency, account data and device hardware.

| Operation | Default motion | Reduced motion |
| --- | ---: | ---: |
| Start navigation to Welcome with the launch overlay removed | 2,051 ms | 974 ms |
| Skip for now to Home with tutorial available | 111 ms | 115 ms |
| Open a warmed tab, range of medians for four tabs | 42–44 ms | 42–44 ms |
| Open Alert Output from Settings | 343 ms | 344 ms |

With normal motion, the guest button existed after a median 1,114 ms. The intro still covered the page. The browser reported about 3.67 MB of JavaScript and 2.22 MB of fonts decoded by Welcome. These sizes describe local resource loads, not network transfer totals.

Three changes to try, in order

1. **Shorten repeat launches.** Keep the full intro for the first visit. On later visits, reveal the screen as soon as the header is ready. Preserve reduced motion.
2. **Load fewer fonts before Welcome.** Move the monospace face and less-used Inter weights off the initial render path. Keep text widths stable and check the timer and Filipino labels for wrapping.
3. **Defer offline downloads.** Start web service worker registration after the first usable screen or during idle time. Its install currently preloads the full shell. Confirm that the first successful online visit still supports a subsequent offline reload.

Rerun the same timings after each change and compare a throttled mobile connection and a physical phone before deciding what to ship.

## Interaction checklist

| Area | What to try |
| --- | --- |
| Account | Mistyped email, wrong domain, short password, expired recovery link, retry after network failure and rapid sign-out followed by sign-in |
| Home and Session | Timer preview, blank names, session replacement, pause and resume, quiet exam alerts and an overnight wake-up across midnight |
| Reviewer | Search, import malformed and valid cards, remove a deck, enter an impossible deadline, create an exam, resume it and retry missed questions |
| Settings | Language and theme changes, tutorial, guide, legal links, disconnected band, sound preview and unsupported vibration |
| Restricted actions | Verify guest and pending locks on /study, /reviewer, /exam and /learning?page=daily, approve Reviewer and verify PDFs stay locked, approve and revoke PDF access while lessons remain available, revoke Reviewer and check both locks, revoke a laptop, retry after a failed admin refresh and verify the correct account after re-entry |
| Physical devices | Check keyboard overlap, screen readers, notifications, vibration, audio routing and Bluetooth disconnect and reconnect |
