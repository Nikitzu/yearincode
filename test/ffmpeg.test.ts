import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('render stops before rendering when ffmpeg is missing, with the install command', () => {
  const empty = mkdtempSync(join(tmpdir(), 'yic-nopath-'));
  const r = spawnSync(process.execPath, ['dist/cli.js', '--demo', '--out', join(empty, 'x.mp4')], { encoding: 'utf8', env: { ...process.env, PATH: empty, Path: empty } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ffmpeg/);
  assert.match(r.stderr, /brew install ffmpeg|apt install ffmpeg|winget install/);
});
