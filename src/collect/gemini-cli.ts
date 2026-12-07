import { readdir, readFile, stat } from 'node:fs/promises';
import { join, posix, win32 } from 'node:path';
import type { Event, Reader, ReadReport } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const SESSION = /^session-.*\.jsonl?$/;

async function* chatFiles(dir: string, since?: Date): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* chatFiles(path, since);
    else if (SESSION.test(entry.name) && (!since || (await stat(path)).mtime >= since)) yield path;
  }
}

interface Conversation {
  sessionId?: string;
  projectHash?: string;
  messages: Map<string, Record<string, any>>;
}

function load(text: string, jsonl: boolean, report: ReadReport): Conversation {
  const c: Conversation = { messages: new Map() };
  const take = (m: any) => {
    if (m && typeof m === 'object' && typeof m.id === 'string' && typeof m.type === 'string') c.messages.set(m.id, m);
  };
  const meta = (r: any) => {
    if (typeof r.sessionId === 'string') c.sessionId = r.sessionId;
    if (typeof r.projectHash === 'string') c.projectHash = r.projectHash;
  };
  if (!jsonl) {
    try {
      const doc = JSON.parse(text);
      meta(doc);
      (Array.isArray(doc?.messages) ? doc.messages : []).forEach(take);
    } catch {
      report.skippedLines++;
    }
    return c;
  }
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let r: any;
    try {
      r = JSON.parse(line);
    } catch {
      report.skippedLines++;
      continue;
    }
    if (!r || typeof r !== 'object') continue;
    if (r.$set && typeof r.$set === 'object') {
      meta(r.$set);
      if (Array.isArray(r.$set.messages)) {
        c.messages.clear();
        r.$set.messages.forEach(take);
      }
    } else if (typeof r.id === 'string' && typeof r.type === 'string') {
      take(r);
    } else {
      meta(r);
      if (Array.isArray(r.messages)) r.messages.forEach(take);
    }
  }
  return c;
}

export const geminiCli: Reader = {
  name: 'gemini-cli',
  label: 'Gemini CLI',
  hint: 'chat logs in ~/.gemini/tmp/<project>/chats. Built from Gemini CLI\'s documented format; move it with --path gemini-cli=<folder>.',
  defaultPaths(platform, _env, home) {
    const p = platform === 'win32' ? win32 : posix;
    return [p.join(home, '.gemini', 'tmp')];
  },
  async survey(dir) {
    let count = 0;
    for await (const _ of chatFiles(dir)) count++;
    return { count, unit: 'chat' };
  },
  async *read(dir, report, since) {
    for await (const file of chatFiles(dir, since)) {
      report.files++;
      const c = load(await readFile(file, 'utf8'), file.endsWith('.jsonl'), report);
      if (!c.sessionId) continue;
      const session = hashId('gemini-cli', c.sessionId);
      const project = hashProject('gemini\0' + (c.projectHash ?? c.sessionId));
      for (const m of c.messages.values()) {
        const at = new Date(m.timestamp);
        if (Number.isNaN(at.getTime())) continue;
        const base = { source: 'gemini-cli' as const, session, at, project };
        if (m.type === 'user') {
          yield { ...base, kind: 'prompt' };
        } else if (m.type === 'gemini') {
          const t = m.tokens ?? {};
          const event: Event = {
            ...base,
            kind: 'reply',
            model: typeof m.model === 'string' ? m.model : undefined,
            provider: 'google',
            tools: Array.isArray(m.toolCalls) ? m.toolCalls.filter((tc: any) => typeof tc?.name === 'string').map((tc: any) => tc.name as string) : [],
          };
          if (m.tokens) event.tokens = { input: Math.max(0, num(t.input) - num(t.cached)), output: num(t.output) + num(t.thoughts), cacheRead: num(t.cached), cacheWrite: 0 };
          yield event;
        }
      }
    }
  },
};
