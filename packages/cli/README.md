# Astewrist build alerts

## Windows, macOS and Linux

Install Node.js 22 or newer and open a terminal at the Astewrist project root, which contains both `apps` and `packages`. The CLI uses built-in Node modules. These commands require no global CLI or npm install.

| System | Terminal | Check the current folder |
| --- | --- | --- |
| Windows | PowerShell or Command Prompt | `dir packages\cli\astewrist.mjs` |
| macOS | Terminal (zsh) | `ls packages/cli/astewrist.mjs` |
| Linux | Terminal (bash) | `ls packages/cli/astewrist.mjs` |

Run each line separately. Replace `CODE` with a fresh six-digit Live code from Settings → Connect Laptop CLI. Pair once, then use status and run as needed.

```text
node -v
node packages/cli/astewrist.mjs pair CODE
node packages/cli/astewrist.mjs status
node packages/cli/astewrist.mjs run node --version
```

A status of zero active jobs means the connection works. For your own job, replace `node --version` with an executable and its arguments. The CLI launches programs without a shell. Shell aliases and built-ins are unavailable. Windows batch files need a command interpreter, for example `node packages/cli/astewrist.mjs run cmd.exe /d /c npm test` for this project's tests after dependency installation. On macOS or Linux use `node packages/cli/astewrist.mjs run npm test`.

The wrapper runs one executable directly and forwards its exit code. Start requires a successful event delivery. The app receives the hostname, executable name, job ID, 15-second heartbeats and exit status. Arguments and program output stay on the laptop. Keep Astewrist open for live alerts. Revoke the laptop in Settings when finished.

The old `pabantay` command remains an alias. Both commands use the same pairing in `~/.pabantay/config.json`.

Set ASTEWRIST_API_URL to the functions base URL (including /functions/v1) to override pairing and reporting. Otherwise reporting uses the paired eventsEndpoint or the default for older configs. Terminal events retry after 1, 2 and 4 seconds.
