import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cursor } from '../src/collect/cursor.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event, ReadReport } from '../src/events.js';

const t = (iso: string) => Date.parse(iso);

function makeDb(withHeaders = true): string {
  const dir = mkdtempSync(join(tmpdir(), 'yic-cur-'));
  const db = new DatabaseSync(join(dir, 'state.vscdb'));
  db.exec('create table ItemTable (key text, value blob); create table cursorDiskKV (key text, value blob);');
  if (withHeaders) db.exec('create table composerHeaders (composerId text, workspaceId text, createdAt integer, lastUpdatedAt integer, isArchived integer, isSubagent integer, recency integer, checkpointAt integer, subagentTypeName text, value text);');
  const kv = db.prepare('insert into cursorDiskKV values (?, ?)');
  const chat = (id: string, created: string, bubbles: [string, number][], model: string) =>
    kv.run('composerData:' + id, JSON.stringify({ composerId: id, text: 'MARKERDRAFT', createdAt: t(created), lastUpdatedAt: t(created) + 60000, modelConfig: { modelName: model }, fullConversationHeadersOnly: bubbles.map(([bubbleId, type]) => ({ bubbleId, type })) }));
  chat('c1', '2026-08-03T09:00:00Z', [['b1', 1], ['b2', 2], ['b3', 1], ['b4', 2]], 'claude-4.5-sonnet');
  kv.run('bubbleId:c1:b3', JSON.stringify({ bubbleId: 'b3', type: 1, text: 'MARKERPROMPT', createdAt: '2026-08-04T10:00:00.000Z' }));
  kv.run('bubbleId:c1:b4', JSON.stringify({ bubbleId: 'b4', type: 2, text: 'MARKERREPLY', createdAt: '2026-08-04T10:00:09.000Z' }));
  chat('c2', '2026-08-05T09:00:00Z', [['x1', 1], ['x2', 2]], 'gpt-5.5');
  chat('sub', '2026-08-05T09:10:00Z', [['s1', 1], ['s2', 2]], 'gpt-5.5');
  chat('empty', '2026-08-06T09:00:00Z', [], 'default');
  kv.run('composerData:broken', 'not json');
  if (withHeaders) {
    const h = db.prepare('insert into composerHeaders values (?,?,?,?,?,?,?,?,?,?)');
    h.run('c1', 'w1', t('2026-08-03T09:00:00Z'), t('2026-08-04T10:00:09Z'), 0, 0, 0, 0, null, JSON.stringify({ composerId: 'c1', totalLinesAdded: 40, totalLinesRemoved: 4, workspaceIdentifier: { uri: { fsPath: '/Users/MARKERUSER/MARKERCUR' } } }));
    h.run('c2', 'w1', t('2026-08-05T09:00:00Z'), t('2026-08-05T09:01:00Z'), 0, 0, 0, 0, null, JSON.stringify({ composerId: 'c2', totalLinesAdded: 2, totalLinesRemoved: 0 }));
    h.run('sub', 'w1', t('2026-08-05T09:10:00Z'), t('2026-08-05T09:11:00Z'), 0, 1, 0, 0, 'explore', JSON.stringify({ composerId: 'sub' }));
  }
  db.close();
  return dir;
}

async function read(dir: string) {
  const report: ReadReport = { skippedLines: 0, files: 0 };
  const events: Event[] = [];
  for await (const e of cursor.read(dir, report)) events.push(e);
  return { report, stats: aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' }) };
}

test('cursor: chats, messages per day, model and lines; subagents and empty chats skipped; read-only', async () => {
  const dir = makeDb();
  const before = statSync(join(dir, 'state.vscdb'));
  const { report, stats } = await read(dir);
  assert.equal(statSync(join(dir, 'state.vscdb')).mtimeMs, before.mtimeMs);
  assert.equal(report.skippedLines, 1);
  assert.equal(stats.sessions.length, 2);
  const c1 = stats.sessions.find((s) => s.id === hashId('cursor', 'c1'))!;
  assert.equal(c1.source, 'cursor');
  assert.deepEqual(c1.days, { '2026-08-03': [1, 1], '2026-08-04': [1, 1] });
  assert.deepEqual(c1.models, { 'claude-4.5-sonnet': 0 });
  assert.deepEqual(c1.providers, { 'claude-4.5-sonnet': 'anthropic' });
  assert.deepEqual(c1.lines, [40, 4]);
  assert.deepEqual(c1.tokens, [0, 0, 0, 0]);
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('cursor: works without the composerHeaders table, from chat data alone', async () => {
  const { stats } = await read(makeDb(false));
  assert.equal(stats.sessions.length, 3);
});

test('cursor: default folders per system', () => {
  assert.deepEqual(cursor.defaultPaths('darwin', {}, '/Users/me'), ['/Users/me/Library/Application Support/Cursor/User/globalStorage']);
  assert.deepEqual(cursor.defaultPaths('linux', {}, '/home/me'), ['/home/me/.config/Cursor/User/globalStorage']);
});
