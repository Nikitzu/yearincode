import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cowork } from '../src/collect/cowork.js';
import { aggregate } from '../src/stats/aggregate.js';
import type { Event } from '../src/events.js';

test('cowork: Claude Code style logs in the desktop app folder count as Cowork', async () => {
  const report = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of cowork.read('test/fixtures/cowork', report)) events.push(e);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' });
  assert.equal(stats.sessions.length, 1);
  assert.equal(stats.sessions[0].source, 'cowork');
  assert.deepEqual(stats.sessions[0].days, { '2026-04-01': [1, 1] });
});

test('cowork: default folders per system', () => {
  assert.deepEqual(cowork.defaultPaths('darwin', {}, '/Users/me'), ['/Users/me/Library/Application Support/Claude/local-agent-mode-sessions']);
  assert.match(cowork.defaultPaths('linux', {}, '/home/me')[0], /\.config\/Claude\/local-agent-mode-sessions$/);
  assert.deepEqual(cowork.defaultPaths('win32', { APPDATA: 'C:\\Users\\me\\AppData\\Roaming' }, 'C:\\Users\\me'), ['C:\\Users\\me\\AppData\\Roaming\\Claude\\local-agent-mode-sessions']);
});

test('cowork: a folder with no logs yields nothing', async () => {
  const report = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of cowork.read('test/fixtures/pi', report)) events.push(e);
  assert.equal(events.length, 0);
});
