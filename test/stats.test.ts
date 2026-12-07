import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateStats } from '../src/stats/schema.js';

const ok = { schema: 1, tool: 'yearincode', machine: 'mac-ab12', year: 2026, generatedAt: '2026-12-06T10:00:00.000Z', sessions: [] };

test('stats: a valid file passes', () => {
  assert.deepEqual(validateStats(ok, 'a.yic.json'), ok);
});

test('stats: schema 1 and schema 2 files are both read, others refused with the file name', () => {
  assert.deepEqual(validateStats({ ...ok, schema: 2 }, 'a.yic.json').schema, 2);
  assert.throws(() => validateStats({ ...ok, schema: 3 }, 'a.yic.json'), /a\.yic\.json.*schema/);
});

test('stats: a providers map must name a provider for each model as text', () => {
  const s = { id: 'a'.repeat(64), source: 'codex', project: 'a'.repeat(12), days: { '2026-01-01': [1, 1] }, hours: { '9': 1 }, models: { 'gpt-5.2': 10 }, providers: { 'gpt-5.2': 'openai' }, tools: {}, tokens: [0, 0, 0, 0], lines: [0, 0], prs: [], first: '2026-01-01T09:00' };
  assert.equal(validateStats({ ...ok, schema: 2, sessions: [s] }, 'p.yic.json').sessions[0].providers!['gpt-5.2'], 'openai');
  assert.throws(() => validateStats({ ...ok, schema: 2, sessions: [{ ...s, providers: { 'gpt-5.2': 5 } }] }, 'p.yic.json'), /providers/);
});

test('stats: a missing field is refused naming it', () => {
  const { year, ...rest } = ok;
  assert.throws(() => validateStats(rest, 'b.yic.json'), /b\.yic\.json.*year/);
});

test('stats: a session with text where a number belongs is refused', () => {
  const bad = { ...ok, sessions: [{ id: 'a'.repeat(64), source: 'pi', project: 'a'.repeat(12), days: { '2026-01-01': ['hi', 1] }, hours: {}, models: {}, tools: {}, tokens: [0, 0, 0, 0], lines: [0, 0], prs: [], first: '2026-01-01T10:00' }] };
  assert.throws(() => validateStats(bad, 'c.yic.json'), /c\.yic\.json.*days/);
});
