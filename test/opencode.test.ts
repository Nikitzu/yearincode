import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { opencode } from '../src/collect/opencode.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

function makeDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'yic-oc-'));
  const db = new DatabaseSync(join(dir, 'opencode.db'));
  db.exec(`create table session (id text, project_id text, directory text, title text, summary_additions integer, summary_deletions integer, tokens_input integer, tokens_output integer, model text, time_created integer, time_updated integer);
    create table message (id text, session_id text, time_created integer, time_updated integer, data text);`);
  const t = (iso: string) => Date.parse(iso);
  db.prepare('insert into session values (?,?,?,?,?,?,?,?,?,?,?)').run('oc-1', 'p1', '/Users/MARKERUSER/MARKEROC', 'MARKERTITLE', 12, 3, 999, 999, 'x', t('2026-07-01T10:00:00Z'), t('2026-07-01T11:00:00Z'));
  db.prepare('insert into session values (?,?,?,?,?,?,?,?,?,?,?)').run('oc-old', 'p1', '/Users/MARKERUSER/MARKEROC', 't', 0, 0, 0, 0, 'x', t('2025-03-01T10:00:00Z'), t('2025-03-01T10:00:00Z'));
  const msg = db.prepare('insert into message values (?,?,?,?,?)');
  msg.run('m1', 'oc-1', t('2026-07-01T10:00:00Z'), 0, JSON.stringify({ role: 'user', time: { created: t('2026-07-01T10:00:00Z') }, model: { providerID: 'anthropic', modelID: 'claude-sonnet-5-5' } }));
  msg.run('m2', 'oc-1', t('2026-07-01T10:00:05Z'), 0, JSON.stringify({ role: 'assistant', providerID: 'anthropic', modelID: 'claude-sonnet-5-5', path: { cwd: '/Users/MARKERUSER/MARKEROC' }, tokens: { input: 10, output: 20, reasoning: 3, cache: { read: 100, write: 7 } }, time: { created: t('2026-07-01T10:00:05Z') } }));
  msg.run('m3', 'oc-1', t('2026-07-01T10:30:00Z'), 0, JSON.stringify({ role: 'user', time: { created: t('2026-07-01T10:30:00Z') } }));
  msg.run('m4', 'oc-1', t('2026-07-01T10:30:05Z'), 0, JSON.stringify({ role: 'assistant', providerID: 'openai', modelID: 'gpt-5.5', tokens: { input: 5, output: 5, cache: { read: 0, write: 0 } }, time: { created: t('2026-07-01T10:30:05Z') } }));
  msg.run('m5', 'oc-1', t('2026-07-01T10:31:00Z'), 0, 'not json');
  db.close();
  return dir;
}

test('opencode: sessions, messages, models with providers, tokens and lines, read-only', async () => {
  const dir = makeDb();
  const before = statSync(join(dir, 'opencode.db'));
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of opencode.read(dir, report)) events.push(e);
  const after = statSync(join(dir, 'opencode.db'));
  assert.equal(after.mtimeMs, before.mtimeMs);
  assert.equal(after.size, before.size);
  assert.equal(report.files, 1);
  assert.equal(report.skippedLines, 1);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' });
  assert.equal(stats.sessions.length, 1);
  const s = stats.sessions[0];
  assert.equal(s.id, hashId('opencode', 'oc-1'));
  assert.equal(s.source, 'opencode');
  assert.deepEqual(s.days, { '2026-07-01': [2, 2] });
  assert.deepEqual(s.tokens, [15, 25, 100, 7]);
  assert.deepEqual(s.models, { 'claude-sonnet-5-5': 30, 'gpt-5.5': 10 });
  assert.deepEqual(s.providers, { 'claude-sonnet-5-5': 'anthropic', 'gpt-5.5': 'openai' });
  assert.deepEqual(s.lines, [12, 3]);
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('opencode: a folder without opencode.db yields nothing', async () => {
  const events: Event[] = [];
  for await (const e of opencode.read(mkdtempSync(join(tmpdir(), 'yic-oc-')), { skippedLines: 0, files: 0 })) events.push(e);
  assert.equal(events.length, 0);
});
