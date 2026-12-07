import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claudeCode } from '../src/collect/claude-code.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

const DIR = 'test/fixtures/claude-code';

async function collect() {
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of claudeCode.read(DIR, report)) events.push(e);
  return { events, report };
}

test('claude-code: reads prompts, replies, tokens, tools, lines and PRs per session', async () => {
  const { events, report } = await collect();
  assert.equal(report.files, 2);
  assert.equal(report.skippedLines, 1);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-test' });
  const a = stats.sessions.find((s) => s.id === hashId('claude-code', 'sess-a'))!;
  assert.ok(a, 'session a present');
  assert.equal(a.source, 'claude-code');
  assert.deepEqual(a.days, { '2026-03-10': [1, 1], '2026-03-11': [1, 1] });
  assert.deepEqual(a.hours, { '9': 1, '2': 1 });
  assert.deepEqual(a.tokens, [11, 22, 100, 5]);
  assert.deepEqual(a.models, { 'claude-opus-4-8': 33 });
  assert.deepEqual(a.tools, { Edit: 1, Write: 1 });
  assert.deepEqual(a.lines, [5, 1]);
  assert.equal(a.prs.length, 1);
  assert.match(a.prs[0], /^[0-9a-f]{12}$/);
  assert.equal(a.first, '2026-03-10T09:15');
  assert.equal(a.night, '2026-03-11T02:30');
});

test('claude-code: sessions started by other apps count as claude-code-sdk, other years are dropped', async () => {
  const { events } = await collect();
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-test' });
  const b = stats.sessions.find((s) => s.id === hashId('claude-code', 'sess-b'))!;
  assert.equal(b.source, 'claude-code-sdk');
  assert.deepEqual(b.days, { '2026-04-01': [1, 1] });
  assert.deepEqual(b.tools, { Bash: 1 });
  assert.equal(stats.sessions.length, 2);
});

test('claude-code: lines follow the requested edits', async () => {
  const { countEditLines } = await import('../src/collect/claude-code.js');
  assert.deepEqual(countEditLines('Write', { content: 'a\nb\nc' }), { added: 3, removed: 0 });
  assert.deepEqual(countEditLines('NotebookEdit', { new_source: 'x\ny' }), { added: 2, removed: 0 });
  assert.deepEqual(countEditLines('Edit', { old_string: 'a\nb\nb', new_string: 'b\na\nc' }), { added: 1, removed: 1 });
  assert.deepEqual(countEditLines('MultiEdit', { edits: [{ old_string: 'x', new_string: 'y' }, { old_string: '', new_string: 'p\nq' }] }), { added: 3, removed: 1 });
  assert.deepEqual(countEditLines('Bash', { command: 'ls' }), { added: 0, removed: 0 });
  assert.deepEqual(countEditLines('Edit', 'nonsense'), { added: 0, removed: 0 });
});

test('claude-code: projects are hashed and distinct', async () => {
  const { events } = await collect();
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-test' });
  const projects = new Set(stats.sessions.map((s) => s.project));
  assert.equal(projects.size, 2);
  for (const p of projects) assert.match(p, /^[0-9a-f]{12}$/);
});
