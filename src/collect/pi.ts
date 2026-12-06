import { posix, win32 } from 'node:path';
import type { Reader } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';
import { jsonlFiles, jsonlRecords } from './jsonl.js';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const pi: Reader = {
  name: 'pi',
  label: 'pi',
  hint: 'move it with PI_CODING_AGENT_DIR or --path pi=<folder>. Only messages to Claude models are counted.',
  defaultPaths(platform, env, home) {
    const { join } = platform === 'win32' ? win32 : posix;
    return [join(env.PI_CODING_AGENT_DIR || join(home, '.pi', 'agent'), 'sessions')];
  },
  async *read(dir, report, since) {
    for await (const file of jsonlFiles(dir, since)) {
      report.files++;
      let session: string | undefined;
      let project: string | undefined;
      let provider: string | undefined;
      for await (const rec of jsonlRecords(file, report)) {
        if (rec.type === 'session' && typeof rec.id === 'string') {
          session = hashId('pi', rec.id);
          project = typeof rec.cwd === 'string' ? hashProject(rec.cwd) : undefined;
          continue;
        }
        if (rec.type === 'model_change') {
          provider = typeof rec.provider === 'string' ? rec.provider : provider;
          continue;
        }
        if (rec.type !== 'message' || !session || typeof rec.timestamp !== 'string') continue;
        const at = new Date(rec.timestamp);
        if (Number.isNaN(at.getTime())) continue;
        const m = rec.message ?? {};
        const base = { source: 'pi' as const, session, at, project };
        if (m.role === 'user' && provider === 'anthropic') {
          yield { ...base, kind: 'prompt' };
        } else if (m.role === 'assistant' && m.provider === 'anthropic') {
          const u = m.usage ?? {};
          const content = Array.isArray(m.content) ? m.content : [];
          yield {
            ...base,
            kind: 'reply',
            model: typeof m.model === 'string' ? m.model : undefined,
            tools: content.filter((c: any) => c?.type === 'toolCall' && typeof c.name === 'string').map((c: any) => c.name as string),
            tokens: { input: num(u.input), output: num(u.output), cacheRead: num(u.cacheRead), cacheWrite: num(u.cacheWrite) },
          };
        }
      }
    }
  },
};
