# Astewrist build alerts

## Windows, macOS and Linux

Install Node.js 22 or newer and open a terminal at the Astewrist project root, which contains both `apps` and `packages`. The CLI uses built-in Node modules. These commands require no global CLI or npm install.

| System | Terminal | Check the current folder |
| --- | --- | --- |
| Windows | PowerShell or Command Prompt | `dir packages\cli\astewrist.mjs` |
| macOS | Terminal (zsh) | `ls packages/cli/astewrist.mjs` |
| Linux | Terminal (bash) | `ls packages/cli/astewrist.mjs` |

In **Settings → Connect Laptop CLI**, get a fresh six-digit Live code. Use the full command shown in the app. In this example, replace `CODE` and the example server address with the values from your app. Check that the server belongs to your deployment. Keep the command private and avoid sharing shell history. Pair once, then use status and run as needed.

```text
node -v
node packages/cli/astewrist.mjs pair CODE --api-url https://example.org/functions/v1
node packages/cli/astewrist.mjs status
node packages/cli/astewrist.mjs run node --version
```

A status of zero active jobs means the connection works. For your own job, replace `node --version` with an executable and its arguments. The CLI launches programs without a shell. Shell aliases and built-ins are unavailable. Windows batch files need a command interpreter, for example `node packages/cli/astewrist.mjs run cmd.exe /d /c npm test` for this project's tests after dependency installation. On macOS or Linux use `node packages/cli/astewrist.mjs run npm test`.

The wrapper runs one executable directly and forwards its exit code. Start requires a successful event delivery. The app receives the hostname, executable name, job ID, 15-second heartbeats and exit status. Arguments and program output stay on the laptop. Keep Astewrist open for live alerts. Revoke the laptop in Settings when finished.

The old `pabantay` command remains an alias. Both commands use the same pairing in `~/.pabantay/config.json`.

The CLI accepts HTTPS servers and HTTP on localhost or 127.0.0.1 for local testing. You can set `ASTEWRIST_API_URL` to the functions base URL, including `/functions/v1`, instead of passing `--api-url` when pairing. An explicit pairing address takes precedence. Reporting stays with the saved events endpoint. Older configurations without a saved endpoint require that environment variable or a fresh pairing.

In **Settings → Connect Laptop CLI**, choose **Revoke** for the laptop you want to disconnect. Wait for confirmation. Removing a local config file alone does not revoke the server credential. Keep the config file private.
