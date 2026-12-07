import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SLIDES } from '../src/slides/page.js';

test('theme-cli: preview writes one image per slide in under 15 s without ffmpeg', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-prev-'));
  const started = Date.now();
  execFileSync(process.execPath, ['dist/cli.js', 'theme', 'preview', 'duotone', '--to', dir], { stdio: 'inherit', env: { ...process.env, PATH: '' } });
  const seconds = (Date.now() - started) / 1000;
  const pngs = readdirSync(dir).filter((f) => f.endsWith('.png'));
  assert.equal(pngs.length, SLIDES.length);
  assert.ok(seconds < 15, 'took ' + seconds + ' s');
});
