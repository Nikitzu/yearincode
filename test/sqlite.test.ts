import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

test('sqlite: databases open read-only and the experimental warning stays hidden', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-sql-'));
  const db = join(dir, 't.db');
  const make = spawnSync(process.execPath, ['--no-warnings', '-e', `const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(${JSON.stringify(db)});d.exec('create table t(x)');d.exec('insert into t values (1)');d.close()`]);
  assert.equal(make.status, 0, String(make.stderr));
  const before = statSync(db).mtimeMs;
  const script = `import(${JSON.stringify(pathToFileURL(join(process.cwd(), 'dist-test/src/collect/sqlite.js')).href)}).then(async ({ openReadOnly }) => {
    const d = openReadOnly(${JSON.stringify(db)});
    console.log(d.prepare('select count(*) c from t').get().c);
    try { d.exec('insert into t values (2)'); console.log('WROTE'); } catch { console.log('refused'); }
    d.close();
  })`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^1\nrefused/);
  assert.doesNotMatch(r.stderr, /ExperimentalWarning|SQLite/);
  assert.equal(statSync(db).mtimeMs, before);
});
