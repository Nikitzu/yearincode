import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

test('cli prints its version', () => {
  const out = execFileSync(process.execPath, ['dist/cli.js', '--version'], { encoding: 'utf8' });
  assert.equal(out.trim(), pkg.version);
});

test('package name and command avoid Claude and Anthropic', () => {
  const names = [pkg.name, ...Object.keys(pkg.bin)].join(' ');
  assert.doesNotMatch(names, /claude|anthropic/i);
});
