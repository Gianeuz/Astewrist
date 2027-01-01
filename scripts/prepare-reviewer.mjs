// Private installations supply their own three modules. Never overwrite them.
import { existsSync, writeFileSync } from 'node:fs';

const directory = new URL('../supabase/functions/pabantay-reviewer-library/', import.meta.url);
const files = ['lessons', 'practice', 'scenarios'].map(name => new URL(name + '.ts', directory));
const present = files.filter(file => existsSync(file));
if (present.length && present.length !== files.length) {
  throw new Error('Incomplete Reviewer library. Restore all three modules before installing.');
}
if (!present.length) {
  for (const file of files) {
    writeFileSync(file, 'export * from "./sample.ts";\n', { flag: 'wx' });
  }
  console.log('Installed sample Reviewer modules.');
}
