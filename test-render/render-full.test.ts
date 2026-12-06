import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('render: the full demo video is 51.5 s', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'yic-f-')), 'demo.mp4');
  execFileSync(process.execPath, ['dist/cli.js', '--demo', '--out', out], { stdio: 'inherit' });
  const d = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' }));
  assert.ok(d >= 51.4 && d <= 51.6, 'duration ' + d);
});

test('export: a year with no data says so and lists the years that have data', () => {
  const r = spawnSync(process.execPath, ['dist/cli.js', 'export', '--year', '2019', '--path', 'claude-code=test/fixtures/claude-code', '--to', mkdtempSync(join(tmpdir(), 'yic-e-'))], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no prompts in 2019/);
  assert.match(r.stderr, /2025, 2026/);
});
