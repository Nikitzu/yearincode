import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from '../src/stats/summarize.js';
import { story } from '../src/story.js';
import { demoStats } from '../src/demo.js';
import type { MachineStats } from '../src/stats/schema.js';

const session = (id: string, days: Record<string, [number, number]>) => ({
  id: id.repeat(64).slice(0, 64), source: 'claude-code' as const, project: 'a'.repeat(12), days,
  hours: { '10': 1 }, models: {}, tools: {}, tokens: [0, 0, 0, 0] as [number, number, number, number],
  lines: [0, 0] as [number, number], prs: [], first: '2026-01-02T10:00',
});

test('summary: adds prompts, days and sessions across stats files', () => {
  const a: MachineStats = { schema: 1, tool: 'yearincode', machine: 'mac-0001', year: 2026, generatedAt: '', sessions: [session('a', { '2026-01-02': [3, 3] })] };
  const b: MachineStats = { ...a, machine: 'linux-0002', sessions: [session('b', { '2026-01-02': [2, 2], '2026-01-05': [1, 1] })] };
  const s = summarize([a, b]);
  assert.equal(s.prompts, 6);
  assert.equal(s.sessions, 2);
  assert.equal(s.activeDays, 2);
  assert.equal(s.machines, 2);
});

test('story: intro and prompts values come from the summary', () => {
  const d = story(summarize([demoStats()]));
  assert.equal(d.year, 2026);
  assert.ok(d.prompts > 1000);
  assert.ok(d.activeDays > 50 && d.activeDays <= 366);
});

test('demo: stats are deterministic and valid', async () => {
  const { validateStats } = await import('../src/stats/schema.js');
  assert.deepEqual(demoStats(), demoStats());
  validateStats(demoStats(), 'demo');
});
