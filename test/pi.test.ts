import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pi } from '../src/collect/pi.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

test('pi: counts messages to every provider, with their tokens, tools and providers', async () => {
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of pi.read('test/fixtures/pi', report)) events.push(e);
  assert.equal(report.files, 1);
  assert.equal(report.skippedLines, 1);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'linux-0001' });
  assert.equal(stats.sessions.length, 1);
  const s = stats.sessions[0];
  assert.equal(s.id, hashId('pi', 'pi-sess-1'));
  assert.equal(s.source, 'pi');
  assert.deepEqual(s.days, { '2026-05-02': [2, 2] });
  assert.deepEqual(s.tokens, [107, 109, 50, 3]);
  assert.deepEqual(s.models, { 'claude-sonnet-5-5': 16, 'qwen3:8b': 200 });
  assert.deepEqual(s.providers, { 'claude-sonnet-5-5': 'anthropic', 'qwen3:8b': 'ollama' });
  assert.deepEqual(s.tools, { bash: 1, read: 1 });
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('pi: PI_CODING_AGENT_DIR moves the default folder', () => {
  const paths = pi.defaultPaths('linux', { PI_CODING_AGENT_DIR: '/x/agent' }, '/home/me');
  assert.deepEqual(paths, ['/x/agent/sessions']);
  assert.deepEqual(pi.defaultPaths('linux', {}, '/home/me'), ['/home/me/.pi/agent/sessions']);
});
