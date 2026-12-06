import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadTheme } from '../src/themes/load.js';

test('theme-cli: theme new writes a complete theme that loads on its own', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-new-'));
  const out = execFileSync(process.execPath, ['dist/cli.js', 'theme', 'new', 'sunset', '--from', 'glass', '--to', dir], { encoding: 'utf8' });
  assert.match(out, /sunset\.json/);
  const json = JSON.parse(readFileSync(join(dir, 'sunset.json'), 'utf8'));
  assert.equal(json.extends, undefined);
  assert.equal(json.name, 'sunset');
  for (const k of ['colors', 'fonts', 'background', 'shapes', 'radius', 'motion', 'alternate']) assert.ok(k in json, k);
  const t = await loadTheme(join(dir, 'sunset.json'));
  assert.equal(t.colors.accent, (await loadTheme('glass')).colors.accent);
});

test('theme-cli: theme new refuses to overwrite a file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-new-'));
  execFileSync(process.execPath, ['dist/cli.js', 'theme', 'new', 'x', '--from', 'paper', '--to', dir]);
  assert.throws(() => execFileSync(process.execPath, ['dist/cli.js', 'theme', 'new', 'x', '--from', 'paper', '--to', dir], { stdio: 'pipe' }), /already exists/);
});
