import { existsSync } from 'node:fs';
import { join, posix, win32 } from 'node:path';
import type { Reader } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';
import { openReadOnly } from './sqlite.js';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const opencode: Reader = {
  name: 'opencode',
  label: 'OpenCode',
  hint: 'the folder that holds opencode.db; move it with XDG_DATA_HOME or --path opencode=<folder>.',
  defaultPaths(platform, env, home) {
    const p = platform === 'win32' ? win32 : posix;
    return [p.join(env.XDG_DATA_HOME || p.join(home, '.local', 'share'), 'opencode')];
  },
  async survey(dir) {
    const file = join(dir, 'opencode.db');
    if (!existsSync(file)) return undefined;
    const db = openReadOnly(file);
    try {
      const r = db.prepare('select count(*) c, min(time_created) a, max(time_updated) b from session').get() as Record<string, number>;
      return { count: num(r.c), unit: 'session', first: r.a ? new Date(r.a) : undefined, last: r.b ? new Date(r.b) : undefined };
    } finally {
      db.close();
    }
  },
  async *read(dir, report, since) {
    const file = join(dir, 'opencode.db');
    if (!existsSync(file)) return;
    report.files++;
    const db = openReadOnly(file);
    try {
      const sessions = db.prepare('select id, directory, time_created, time_updated, summary_additions, summary_deletions from session').all() as Record<string, any>[];
      const messages = db.prepare('select session_id, time_created, data from message order by time_created').all() as Record<string, any>[];
      const known = new Map<string, Record<string, any>>();
      for (const s of sessions) {
        if (typeof s.id !== 'string') continue;
        if (since && num(s.time_updated) && num(s.time_updated) < since.getTime()) continue;
        known.set(s.id, s);
        if (num(s.summary_additions) || num(s.summary_deletions)) {
          yield { source: 'opencode', session: hashId('opencode', s.id), at: new Date(num(s.time_updated) || num(s.time_created)), project: typeof s.directory === 'string' ? hashProject(s.directory) : undefined, kind: 'activity', lines: { added: num(s.summary_additions), removed: num(s.summary_deletions) } };
        }
      }
      for (const m of messages) {
        const s = known.get(m.session_id);
        if (!s) continue;
        let data: Record<string, any>;
        try {
          data = JSON.parse(m.data);
        } catch {
          report.skippedLines++;
          continue;
        }
        const at = new Date(num(data?.time?.created) || num(m.time_created));
        if (Number.isNaN(at.getTime()) || at.getTime() === 0) {
          report.skippedLines++;
          continue;
        }
        const base = { source: 'opencode' as const, session: hashId('opencode', s.id), at, project: typeof s.directory === 'string' ? hashProject(s.directory) : undefined };
        if (data.role === 'user') {
          yield { ...base, kind: 'prompt' };
        } else if (data.role === 'assistant') {
          const t = data.tokens ?? {};
          yield {
            ...base,
            kind: 'reply',
            model: typeof data.modelID === 'string' ? data.modelID : undefined,
            provider: typeof data.providerID === 'string' ? data.providerID : undefined,
            tokens: { input: num(t.input), output: num(t.output), cacheRead: num(t.cache?.read), cacheWrite: num(t.cache?.write) },
          };
        }
      }
    } finally {
      db.close();
    }
  },
};
