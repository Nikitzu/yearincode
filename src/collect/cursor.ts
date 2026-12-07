import { existsSync } from 'node:fs';
import { join, posix, win32 } from 'node:path';
import type { Event, Reader } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';
import { openReadOnly } from './sqlite.js';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const parse = (v: unknown): any => {
  try {
    return JSON.parse(typeof v === 'string' ? v : Buffer.from(v as Uint8Array).toString('utf8'));
  } catch {
    return undefined;
  }
};
const when = (v: unknown): Date | undefined => {
  const d = typeof v === 'number' ? new Date(v) : typeof v === 'string' ? new Date(v) : undefined;
  return d && !Number.isNaN(d.getTime()) && d.getTime() > 0 ? d : undefined;
};

export const cursor: Reader = {
  name: 'cursor',
  label: 'Cursor',
  hint: 'best effort: chats, messages, models and lines from Cursor\'s state.vscdb, no tokens. Move it with --path cursor=<folder>.',
  defaultPaths(platform, env, home) {
    if (platform === 'darwin') return [posix.join(home, 'Library', 'Application Support', 'Cursor', 'User', 'globalStorage')];
    if (platform === 'win32') return [win32.join(env.APPDATA || win32.join(home, 'AppData', 'Roaming'), 'Cursor', 'User', 'globalStorage')];
    return [posix.join(env.XDG_CONFIG_HOME || posix.join(home, '.config'), 'Cursor', 'User', 'globalStorage')];
  },
  async survey(dir) {
    const file = join(dir, 'state.vscdb');
    if (!existsSync(file)) return undefined;
    const db = openReadOnly(file);
    try {
      const r = db.prepare("select count(*) c from cursorDiskKV where key like 'composerData:%'").get() as Record<string, number>;
      return { count: num(r.c), unit: 'chat' };
    } finally {
      db.close();
    }
  },
  async *read(dir, report, since) {
    const file = join(dir, 'state.vscdb');
    if (!existsSync(file)) return;
    report.files++;
    const db = openReadOnly(file);
    try {
      const tables = new Set((db.prepare("select name from sqlite_master where type='table'").all() as { name: string }[]).map((r) => r.name));
      const headers = new Map<string, Record<string, any>>();
      if (tables.has('composerHeaders')) {
        for (const h of db.prepare('select composerId, isSubagent, value from composerHeaders').all() as Record<string, any>[]) headers.set(h.composerId, { isSubagent: !!h.isSubagent, ...(parse(h.value) ?? {}) });
      }
      const bubble = db.prepare('select value from cursorDiskKV where key = ?');
      for (const row of db.prepare("select key, value from cursorDiskKV where key like 'composerData:%'").all() as Record<string, any>[]) {
        const data = parse(row.value);
        const id = String(row.key).slice('composerData:'.length);
        if (!data || typeof data !== 'object') {
          report.skippedLines++;
          continue;
        }
        const header = headers.get(id) ?? {};
        if (header.isSubagent) continue;
        const start = when(data.createdAt) ?? when(header.createdAt);
        if (!start) continue;
        if (since && (when(data.lastUpdatedAt) ?? start) < since) continue;
        const session = hashId('cursor', id);
        const path = header.workspaceIdentifier?.uri?.fsPath;
        const base = { source: 'cursor' as const, session, project: typeof path === 'string' ? hashProject(path) : hashProject('cursor\0' + id) };
        const model = typeof data.modelConfig?.modelName === 'string' && data.modelConfig.modelName !== 'default' ? data.modelConfig.modelName : undefined;
        const list = Array.isArray(data.fullConversationHeadersOnly) ? data.fullConversationHeadersOnly : [];
        for (const b of list) {
          if (b?.type !== 1 && b?.type !== 2) continue;
          const stored = typeof b.bubbleId === 'string' ? parse((bubble.get(`bubbleId:${id}:${b.bubbleId}`) as Record<string, any> | undefined)?.value) : undefined;
          const at = when(stored?.createdAt) ?? start;
          const event: Event = b.type === 1 ? { ...base, at, kind: 'prompt' } : { ...base, at, kind: 'reply', model };
          yield event;
        }
        if (list.length && model) yield { ...base, at: start, kind: 'activity', model, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } };
        if (num(header.totalLinesAdded) || num(header.totalLinesRemoved)) {
          yield { ...base, at: start, kind: 'activity', lines: { added: num(header.totalLinesAdded), removed: num(header.totalLinesRemoved) } };
        }
      }
    } finally {
      db.close();
    }
  },
};
