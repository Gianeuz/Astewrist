// Run from the private repository root. Read the current working copy of
// tracked sources, including new paths marked with "git add --intent-to-add".
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const output = resolve(process.argv[2] || '../Astewrist-public');
const allowed = [
  /^(?:\.gitignore|README\.md|package(?:-lock)?\.json|tsconfig\.base\.json|vercel\.json|vitest\.config\.mts)$/,
  /^apps\/mobile\/(?:\.gitignore|\.env\.example|(?:app|eas|package|tsconfig)\.json|metro\.config\.js|scripts\/offline\.mjs)$/,
  /^apps\/mobile\/(?:app|src)\/[\w./()\[\]-]+\.(?:tsx?|css|mjs|json)$/,
  /^apps\/mobile\/(?:assets|public)\/[\w./-]+\.(?:png|wav|mp3|webmanifest|html)$/,
  /^packages\/(?:ble|cli|core)\/(?:[\w./-]+\.(?:ts|mjs)|(?:tsconfig|package)\.json)$/,
  /^supabase\/(?:config\.toml|functions\/(?!pabantay-reviewer-library\/(?:lessons|practice|scenarios)\.ts$)[\w./-]+\.ts|migrations\/\d+_pabantay_\w+\.sql|tests\/(?:study-sync\.(?:sql|sh)|reviewer-access\.sql))$/,
  /^scripts\/(?:check-controls\.mjs|build-android-test\.sh|prepare-reviewer\.mjs|generate-earbud-tones\.mjs)$/,
  /^logos\/(?:exports\/)?[\w.-]+\.(?:png|svg|gif)$/,
];
const ignored = new Set(execFileSync('git', ['ls-files', '--cached', '--ignored', '--exclude-standard', '-z'],
  { encoding: 'utf8' }).split('\0'));
const files = execFileSync('git', ['ls-files', '--cached', '-z'], { encoding: 'utf8' })
  .split('\0').filter(path => !ignored.has(path) && allowed.some(rule => rule.test(path)));
if (!files.includes('package.json') || !files.includes('apps/mobile/.env.example'))
  throw Error('Run from the Astewrist repository root.');

// Check for common accidental disclosures without printing matched values.
// Also review the resulting files and run a dedicated credential scanner.
const sensitive = [
  /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/,
  /(?:sb_secret_|sb_publishable_|sbp_|pbt_|gh[pousr]_|github_pat_|sk-proj-|AKIA)[\w-]{16,}/,
  /eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/,
  /postgres(?:ql)?:\/\/[^\s:]+:[^\s@]+@/i,
  /\b[a-z0-9]{20}\.supabase\.co\b/i,
  /project_id\s*=\s*["'][a-z]{20}["']/,
  /\bu\.id\s*=\s*'[a-f0-9-]{36}'/i,
  /(?:\/home\/|\/Users\/|[a-z]:\\Users\\)[\w.-]+[\\/]/i,
];
const sources = files.map(path => {
  if (realpathSync(path) !== resolve(path) || !lstatSync(path).isFile())
    throw Error('Unexpected link or non-file at ' + path);
  const data = readFileSync(path);
  const text = data.toString('utf8');
  if (sensitive.some(rule => rule.test(text)) ||
      (path.startsWith('supabase/migrations/') && /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text)))
    throw Error('Review possible private data in ' + path);
  return { path, data, mode: lstatSync(path).mode & 0o755 };
});
// Refuse to overwrite a previous export, its Git history, or local changes.
mkdirSync(output);
for (const { path, data, mode } of sources) {
  const target = join(output, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data, { mode, flag: 'wx' });
}
console.log('Exported ' + files.length + ' files without Git history to ' + output);
