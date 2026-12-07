import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codex } from '../src/collect/codex.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

async function read() {
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of codex.read('test/fixtures/codex/sessions', report)) events.push(e);
  return { report, stats: aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' }) };
}

test('codex: prompts, replies, model, tokens, tools and patch lines per session', async () => {
  const { report, stats } = await read();
  assert.equal(report.files, 1);
  assert.equal(report.skippedLines, 1);
  assert.equal(stats.sessions.length, 1);
  const s = stats.sessions[0];
  assert.equal(s.id, hashId('codex', 'codex-sess-1'));
  assert.equal(s.source, 'codex');
  assert.deepEqual(s.days, { '2026-06-01': [1, 1], '2026-06-02': [1, 1] });
  assert.deepEqual(s.tokens, [90, 30, 60, 0]);
  assert.deepEqual(s.models, { 'gpt-5.5': 120 });
  assert.deepEqual(s.providers, { 'gpt-5.5': 'openai' });
  assert.deepEqual(s.tools, { apply_patch: 1, shell: 1 });
  assert.deepEqual(s.lines, [2, 1]);
  assert.equal(s.night, undefined);
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('codex: CODEX_HOME moves the default folder', () => {
  assert.deepEqual(codex.defaultPaths('linux', { CODEX_HOME: '/x/codex' }, '/home/me'), ['/x/codex/sessions']);
  assert.deepEqual(codex.defaultPaths('darwin', {}, '/Users/me'), ['/Users/me/.codex/sessions']);
});
