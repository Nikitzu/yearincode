import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geminiCli } from '../src/collect/gemini-cli.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

test('gemini-cli: reads .json and .jsonl chat logs, keeping the last copy of each message', async () => {
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of geminiCli.read('test/fixtures/gemini-cli/tmp', report)) events.push(e);
  assert.equal(report.files, 2);
  assert.equal(report.skippedLines, 1);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' });
  assert.equal(stats.sessions.length, 2);
  const a = stats.sessions.find((s) => s.id === hashId('gemini-cli', 'gem-1'))!;
  assert.equal(a.source, 'gemini-cli');
  assert.deepEqual(a.days, { '2026-09-10': [1, 1] });
  assert.deepEqual(a.tokens, [30, 15, 20, 0]);
  assert.deepEqual(a.models, { 'gemini-3-pro': 45 });
  assert.deepEqual(a.providers, { 'gemini-3-pro': 'google' });
  assert.deepEqual(a.tools, { read_file: 1 });
  const b = stats.sessions.find((s) => s.id === hashId('gemini-cli', 'gem-2'))!;
  assert.deepEqual(b.days, { '2026-09-11': [1, 1] });
  assert.deepEqual(b.tokens, [30, 6, 0, 0]);
  assert.deepEqual(b.tools, { replace: 1, run_shell_command: 1 });
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('gemini-cli: default folder', () => {
  assert.deepEqual(geminiCli.defaultPaths('darwin', {}, '/Users/me'), ['/Users/me/.gemini/tmp']);
});
