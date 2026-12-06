import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  return e.isDirectory() ? files(p) : e.name.endsWith('.test.js') ? [p] : [];
});

const dir = process.argv[2];
const list = files(dir).sort();
if (!list.length) {
  console.error(`no test files in ${dir}`);
  process.exit(1);
}
const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...process.argv.slice(3), ...list], { stdio: 'inherit' });
process.exit(r.status ?? 1);
