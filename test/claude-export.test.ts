import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { readClaudeExport } from '../src/collect/claude-export.js';
import { aggregate } from '../src/stats/aggregate.js';
import { hashId } from '../src/stats/hash.js';
import type { Event } from '../src/events.js';

function exportZip(conversations: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'yic-exp-'));
  const path = join(dir, 'data-2026-12-06.zip');
  writeFileSync(path, zipSync({
    'users.json': strToU8(JSON.stringify([{ uuid: 'u1', full_name: 'MARKERNAME', email_address: 'MARKER@example.com' }])),
    'conversations.json': strToU8(JSON.stringify(conversations)),
  }));
  return path;
}

const CONVERSATIONS = [
  {
    uuid: 'conv-1', name: 'MARKERTITLE', created_at: '2026-03-01T10:00:00.000Z', updated_at: '2026-03-01T10:05:00.000Z',
    chat_messages: [
      { uuid: 'm1', sender: 'human', text: 'MARKERPROMPT hello', created_at: '2026-03-01T10:00:00.000Z', content: [{ type: 'text', text: 'MARKERPROMPT hello' }] },
      { uuid: 'm2', sender: 'assistant', text: 'MARKERREPLY hi', created_at: '2026-03-01T10:00:05.000Z' },
      { uuid: 'm3', sender: 'human', text: 'MARKERPROMPT again', created_at: '2026-03-02T23:30:00.000Z' },
      { uuid: 'm4', sender: 'assistant', text: 'MARKERREPLY again', created_at: '2026-03-02T23:30:04.000Z' },
    ],
  },
  { id: 'conv-2', messages: [{ role: 'user', timestamp: '2026-04-05T08:00:00Z' }, { role: 'assistant', timestamp: '2026-04-05T08:00:02Z' }] },
  { uuid: 'conv-old', chat_messages: [{ sender: 'human', created_at: '2025-06-01T08:00:00Z' }] },
  { uuid: 'conv-broken', chat_messages: [{ sender: 'human' }, 'nonsense', null] },
];

test('claude-app: counts conversations and messages per day from the export zip', async () => {
  const events: Event[] = [];
  const report = { skippedLines: 0, files: 0 };
  for await (const e of readClaudeExport(exportZip(CONVERSATIONS), report)) events.push(e);
  assert.equal(report.files, 1);
  assert.equal(report.skippedLines, 3);
  const stats = aggregate(events, { year: 2026, timeZone: 'UTC', machine: 'mac-aaaa' });
  assert.equal(stats.sessions.length, 2);
  const c1 = stats.sessions.find((s) => s.id === hashId('claude-app', 'conv-1'))!;
  assert.equal(c1.source, 'claude-app');
  assert.deepEqual(c1.days, { '2026-03-01': [1, 1], '2026-03-02': [1, 1] });
  const c2 = stats.sessions.find((s) => s.id === hashId('claude-app', 'conv-2'))!;
  assert.deepEqual(c2.days, { '2026-04-05': [1, 1] });
  assert.ok(!JSON.stringify(stats).includes('MARKER'));
});

test('claude-app: a zip without conversations.json is refused clearly', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yic-exp-'));
  const path = join(dir, 'x.zip');
  writeFileSync(path, zipSync({ 'other.json': strToU8('[]') }));
  await assert.rejects(async () => { for await (const _ of readClaudeExport(path, { skippedLines: 0, files: 0 })) void _; }, /conversations\.json/);
});
