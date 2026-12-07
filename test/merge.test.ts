import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { summarize } from '../src/stats/summarize.js';
import { loadStatsInputs } from '../src/merge.js';
import type { MachineStats, SessionStats } from '../src/stats/schema.js';

const S = (id: string, prompts: number, day = '2026-02-03'): SessionStats => ({
  id: id.repeat(64).slice(0, 64), source: 'claude-code', project: 'b'.repeat(12), days: { [day]: [prompts, prompts] },
  hours: { '9': prompts }, models: {}, tools: { Bash: prompts }, tokens: [prompts, prompts, 0, 0], lines: [prompts, 0], prs: [], first: day + 'T09:00',
});
const M = (machine: string, sessions: SessionStats[], year = 2026): MachineStats => ({ schema: 1, tool: 'yearincode', machine, year, generatedAt: '2026-12-01T00:00:00.000Z', sessions });

test('merge: a session found on two machines is counted once', () => {
  const laptop = M('mac-aaaa', [S('a', 10), S('c', 5)]);
  const desk = M('linux-bbbb', [S('b', 7), S('c', 5)]);
  const s = summarize([laptop, desk]);
  assert.equal(s.prompts, 10 + 7 + 5);
  assert.equal(s.sessions, 3);
  assert.equal(s.tools.Bash, 22);
  assert.equal(s.machines, 2);
});

test('merge: schema 1 files merge with schema 2 files, Claude models default to anthropic', () => {
  const old: MachineStats = { ...M('mac-aaaa', [{ ...S('a', 4), models: { 'claude-opus-4-8': 40 } }]), schema: 1 };
  const now: MachineStats = { ...M('linux-bbbb', [{ ...S('b', 6), models: { 'gpt-5.2': 60 }, providers: { 'gpt-5.2': 'openai' } }]), schema: 2 };
  const s = summarize([old, now]);
  assert.equal(s.prompts, 10);
  assert.deepEqual(s.providers, { 'claude-opus-4-8': 'anthropic', 'gpt-5.2': 'openai' });
});

test('merge: a folder of stats files is read whole, other files are ignored', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-m-'));
  writeFileSync(join(dir, 'mac-aaaa.yic.json'), JSON.stringify(M('mac-aaaa', [S('a', 1)])));
  writeFileSync(join(dir, 'linux-bbbb.yic.json'), JSON.stringify(M('linux-bbbb', [S('b', 2)])));
  writeFileSync(join(dir, 'notes.txt'), 'hello');
  const files = await loadStatsInputs([dir]);
  assert.deepEqual(files.map((f) => f.machine).sort(), ['linux-bbbb', 'mac-aaaa']);
});

test('merge: files from different years are refused', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-m-'));
  const a = join(dir, 'a.yic.json');
  const b = join(dir, 'b.yic.json');
  writeFileSync(a, JSON.stringify(M('mac-aaaa', [S('a', 1)], 2026)));
  writeFileSync(b, JSON.stringify(M('mac-bbbb', [S('b', 1)], 2025)));
  await assert.rejects(loadStatsInputs([a, b]), /different years/);
});

test('merge: an empty folder is refused with a hint', async () => {
  await assert.rejects(loadStatsInputs([mkdtempSync(join(tmpdir(), 'yic-m-'))]), /no \.yic\.json files/);
});
