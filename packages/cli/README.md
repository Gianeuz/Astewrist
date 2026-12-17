# Astewrist build alerts

Run `npm install` at the workspace root with Node 22. In Settings, generate a live pairing code while signed in. From the workspace root run `npm exec --offline -- astewrist pair <code>` with the displayed six digits, then `npm exec --offline -- astewrist status`. Use `npm exec --offline -- astewrist run npm test` to monitor a command. For a global command, run `npm link` inside this directory.

The wrapper runs one executable directly and forwards its exit code. Start requires a successful event delivery. The app receives the hostname, executable name, job ID, 15-second heartbeats and exit status. Arguments and program output stay on the laptop. Keep Astewrist open for live alerts. Revoke the laptop in Settings when finished.

The old `pabantay` command remains an alias. Both commands use the same pairing in `~/.pabantay/config.json`.
