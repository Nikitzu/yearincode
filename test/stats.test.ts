import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateStats } from '../src/stats/schema.js';

const ok = { schema: 1, tool: 'yearincode', machine: 'mac-ab12', year: 2026, generatedAt: '2026-12-06T10:00:00.000Z', sessions: [] };

test('stats: a valid file passes', () => {
  assert.deepEqual(validateStats(ok, 'a.yic.json'), ok);
});

test('stats: unknown schema version is refused with the file name', () => {
  assert.throws(() => validateStats({ ...ok, schema: 2 }, 'a.yic.json'), /a\.yic\.json.*schema/);
});

test('stats: a missing field is refused naming it', () => {
  const { year, ...rest } = ok;
  assert.throws(() => validateStats(rest, 'b.yic.json'), /b\.yic\.json.*year/);
});

test('stats: a session with text where a number belongs is refused', () => {
  const bad = { ...ok, sessions: [{ id: 'a'.repeat(64), source: 'pi', project: 'a'.repeat(12), days: { '2026-01-01': ['hi', 1] }, hours: {}, models: {}, tools: {}, tokens: [0, 0, 0, 0], lines: [0, 0], prs: [], first: '2026-01-01T10:00' }] };
  assert.throws(() => validateStats(bad, 'c.yic.json'), /c\.yic\.json.*days/);
});
