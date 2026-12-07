import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import { isolatedEnv } from './support/env.js';

test('privacy: exported stats contain no planted text, paths, project names or usernames', () => {
  const out = mkdtempSync(join(tmpdir(), 'yic-'));
  const zip = join(out, 'export.zip');
  writeFileSync(zip, zipSync({ 'conversations.json': strToU8(JSON.stringify([{ uuid: 'MARKERCONV', name: 'MARKERTITLE', chat_messages: [{ sender: 'human', text: 'MARKERPROMPT', created_at: '2026-02-02T10:00:00Z' }] }])) }));
  const printed = execFileSync(process.execPath, ['dist/cli.js', 'export', '--year', '2026', '--path', 'claude-code=test/fixtures/claude-code', '--path', 'pi=test/fixtures/pi', '--path', 'codex=test/fixtures/codex/sessions', '--path', 'opencode=' + out, '--path', 'cursor=' + out, '--path', 'gemini-cli=test/fixtures/gemini-cli/tmp', '--claude-export', zip, '--to', out], { encoding: 'utf8', env: isolatedEnv(out) });
  const file = printed.trim().split('\n').map((l) => l.match(/(\S+\.yic\.json)/)?.[1]).find(Boolean)!;
  assert.ok(file, 'export prints the file it wrote: ' + printed);
  const text = readFileSync(file, 'utf8');
  for (const marker of ['MARKER', 'secret.ts', '/Users/', '/home/', 'github.com', 'pi-sess-1', 'sess-a']) assert.ok(!text.includes(marker), marker + ' leaked');
  const json = JSON.parse(text);
  assert.match(json.machine, /^(mac|linux|windows)-[0-9a-f]{4}$/);
  assert.equal(json.sessions.length, 7);
});
