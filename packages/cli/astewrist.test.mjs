import { it, expect } from 'vitest';
import { mkdtempSync, statSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

it('pairs privately and reports command results without arguments or output', () => {
  const home = mkdtempSync(join(tmpdir(), 'astewrist-test-'));
  try {
    const mock = `import {appendFileSync} from 'node:fs'
 let failed=false;globalThis.setTimeout=(fn)=>queueMicrotask(fn);
 globalThis.fetch=async(url,opts)=>{
 const payload=JSON.parse(opts.body)
 if(payload.action==='exchange')return Response.json({eventsEndpoint:'https://example.org/events',token:'pbt_'+crypto.randomUUID()})
 if(url!=="https://example.org/events")throw Error(url);
 if(payload.event!=="job.started"&&!failed){failed=true;throw Error("offline")}
 appendFileSync(process.env.HOME+'/events',JSON.stringify(payload)+'\\n')
 return Response.json({ok:true})
 }`;
    const run = (...args) =>
      spawnSync(
        process.execPath,
        [
          '--import',
          'data:text/javascript,' + encodeURIComponent(mock),
          fileURLToPath(new URL('./astewrist.mjs', import.meta.url)),
          ...args,
        ],
        { env: { ...process.env, HOME: home, USERPROFILE: home } },
      );
    expect(run('pair', '123456').status).toBe(0);
    if (process.platform !== 'win32')
      expect(statSync(join(home, '.pabantay/config.json')).mode & 0o777).toBe(0o600);
    expect(run('run', process.execPath, '-e', "console.log('private output')").status).toBe(0);
    expect(run('run', process.execPath, '-e', 'process.exit(7)').status).toBe(7);
    expect(run('run', 'missing-astewrist-program').stderr.toString()).toContain('ENOENT');
    const events = readFileSync(join(home, 'events'), 'utf8');
    expect(events).not.toContain('private output');
    expect(
      events
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l).event),
    ).toEqual([
      'job.started',
      'job.completed',
      'job.started',
      'job.crashed',
      'job.started',
      'job.crashed',
    ]);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
