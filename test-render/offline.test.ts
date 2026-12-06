import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { before } from 'node:test';
import { findChrome } from '../src/render/chrome.js';

before(async () => {
  await findChrome();
});

const guard = pathToFileURL(join(process.cwd(), 'dist-test/test/support/no-network.js')).href;

test('offline: export and render make no network calls once Chrome is cached', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-off-'));
  const run = (args: string[]) => execFileSync(process.execPath, ['--import', guard, 'dist/cli.js', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  run(['export', '--year', '2026', '--name', 'mac-aaaa', '--path', 'claude-code=test/fixtures/claude-code', '--path', 'pi=test/fixtures/pi', '--to', dir]);
  const out = run(['render', dir, '--out', join(dir, 'v.mp4'), '--theme', 'glass']);
  assert.match(out, /wrote .*v\.mp4/);
});

test('offline: the guard really blocks outside addresses', () => {
  assert.throws(() => execFileSync(process.execPath, ['--import', guard, '-e', "require('node:net').connect(443, '1.1.1.1')"], { stdio: 'pipe' }), /network call blocked/);
});
