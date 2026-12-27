#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { homedir, hostname } from 'node:os';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { randomUUID } from 'node:crypto';

const directory = join(homedir(), '.pabantay');
const path = join(directory, 'config.json');
const hostName = hostname();
const override = process.env.ASTEWRIST_API_URL?.trim();
// Pair against the server displayed in the app. Never silently contact another deployment.
function functionsBase(value) {
  if (!value) throw Error('Use the full pairing command from Settings or set ASTEWRIST_API_URL.');
  const url = validEndpoint(value);
  if (!url) throw Error('Use an HTTPS functions URL or a local development server.');
  return url.replace(/\/+$/, '');
}
function validEndpoint(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash) return undefined;
    if (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    )
      return url.href;
  } catch {}
  return undefined;
}

async function request(url, body, token) {
  const response = await fetch(
    url,
    {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(7000),
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!response.ok)
    throw Error('Astewrist returned ' + response.status + '. Check your connection or pair again.');
  return response.json();
}
async function main([action, ...args]) {
  if (action === 'pair') {
    const hasServer = args.at(-2) === '--api-url';
    const code = (hasServer ? args.slice(0, -2) : args).join('');
    if (!/^\d{6}$/.test(code)) throw Error('Enter the six-digit live code from Settings.');
    const base = functionsBase(hasServer ? args.at(-1) : override);
    const { token, eventsEndpoint: target } = await request(base + '/pabantay-cli-pair', {
      action: 'exchange',
      code,
      label: hostName,
    });
    if (typeof token !== 'string' || !token.startsWith('pbt_'))
      throw Error('Unexpected pairing response.');
    const endpoint = validEndpoint(target ?? base + '/pabantay-job-events');
    if (!endpoint || new URL(endpoint).origin !== new URL(base).origin)
      throw Error('Unexpected job server. Check the pairing address.');
    await mkdir(directory, { mode: 0o700, recursive: true });
    const temp = path + '.' + randomUUID();
    await writeFile(temp, JSON.stringify({ token, eventsEndpoint: endpoint }), {
      mode: 0o600,
      flag: 'wx',
    });
    await rename(temp, path);
    console.log('Paired with Astewrist.');
    return;
  }
  if (action !== 'status' && (action !== 'run' || !args.length)) {
    console.log('astewrist pair <code> --api-url <functions-url> | astewrist run <program> [args...] | astewrist status');
    return;
  }
  const config = await readFile(path, 'utf8').catch(() => {
    throw Error('First run astewrist pair <code>');
  });
  const { token, eventsEndpoint: saved } = JSON.parse(config);
  let eventsEndpoint = validEndpoint(saved);
  if (saved && !eventsEndpoint) throw Error('Invalid job server. Pair again from Settings.');
  eventsEndpoint ??= functionsBase(override) + '/pabantay-job-events';
  if (action === 'status') {
    const { activeJobs } = await request(eventsEndpoint, undefined, token);
    console.log('Paired · active jobs:', activeJobs.length);
    return;
  }
  // Send only the executable name, never arguments, source, environment or terminal output.
  const jobId = randomUUID(),
    command = basename(args[0]);
  const report = (event, extra = {}) =>
    request(eventsEndpoint, { jobId, command, hostName, event, ...extra }, token);
  await report('job.started');
  const child = spawn(args[0], args.slice(1), { stdio: 'inherit', shell: false });
  let signal;
  for (const name of ['SIGINT', 'SIGTERM'])
    process.once(name, () => {
      signal = name;
      child.kill(name);
    });
  let inFlight;
  const heartbeat = setInterval(() => {
    if (inFlight) return;
    inFlight = report('job.heartbeat')
      .catch(() => console.warn('Heartbeat delivery failed.'))
      .finally(() => {
        inFlight = undefined;
      });
  }, 15000);
  const code = await new Promise((resolve) => {
    child.once('error', (err) => {
      console.error(err.code, err.message);
      resolve(err.code === 'EACCES' ? 126 : 127);
    });
    child.once('close', (exit, sig) => {
      signal ??= sig;
      resolve(exit ?? 1);
    });
  });
  clearInterval(heartbeat);
  await inFlight;
  process.exitCode = code;
  for (let attempt = 0; ; attempt++) {
    try {
      await report(signal ? 'job.cancelled' : code ? 'job.crashed' : 'job.completed', {
        exitCode: code,
      });
      break;
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
main(process.argv.slice(2)).catch((err) => {
  console.error(err.message);
  process.exitCode ||= 1;
});
