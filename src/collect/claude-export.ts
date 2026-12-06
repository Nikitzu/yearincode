import { readFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import type { Event, ReadReport } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';

const HUMAN = new Set(['human', 'user']);
const ASSISTANT = new Set(['assistant']);

export async function* readClaudeExport(zipPath: string, report: ReadReport): AsyncGenerator<Event> {
  const files = unzipSync(new Uint8Array(await readFile(zipPath)), { filter: (f) => /(^|\/)conversations\.json$/.test(f.name) });
  const name = Object.keys(files)[0];
  if (!name) throw new Error(`${zipPath}: no conversations.json inside. Is this the zip from Claude app → Settings → Privacy → Export data?`);
  report.files++;
  const conversations = JSON.parse(strFromU8(files[name]));
  if (!Array.isArray(conversations)) throw new Error(`${zipPath}: conversations.json is not a list`);
  for (const c of conversations) {
    const id = c?.uuid ?? c?.id;
    const messages = c?.chat_messages ?? c?.messages;
    if (typeof id !== 'string' || !Array.isArray(messages)) {
      report.skippedLines++;
      continue;
    }
    const session = hashId('claude-app', id);
    const project = hashProject('claude-app\0' + (typeof c.project_uuid === 'string' ? c.project_uuid : 'chats'));
    for (const m of messages) {
      const who = m?.sender ?? m?.role;
      const when = m?.created_at ?? m?.timestamp;
      const at = typeof when === 'string' ? new Date(when) : undefined;
      if (!at || Number.isNaN(at.getTime()) || (!HUMAN.has(who) && !ASSISTANT.has(who))) {
        report.skippedLines++;
        continue;
      }
      yield { source: 'claude-app', session, at, project, kind: HUMAN.has(who) ? 'prompt' : 'reply' };
    }
  }
}
