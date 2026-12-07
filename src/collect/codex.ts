import { posix, win32 } from 'node:path';
import type { Event, Reader } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';
import { jsonlFiles, jsonlRecords } from './jsonl.js';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function patchLines(text: string): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('***')) continue;
    if (line.startsWith('+')) added++;
    else if (line.startsWith('-')) removed++;
  }
  return { added, removed };
}

function callLines(name: string, args: unknown): { added: number; removed: number } | undefined {
  let text = typeof args === 'string' ? args : '';
  try {
    const parsed = JSON.parse(text);
    text = typeof parsed?.input === 'string' ? parsed.input : typeof parsed?.patch === 'string' ? parsed.patch : text;
  } catch {
    text = typeof args === 'string' ? args : '';
  }
  if (name !== 'apply_patch' && !text.includes('*** Begin Patch')) return undefined;
  const lines = patchLines(text);
  return lines.added || lines.removed ? lines : undefined;
}

export const codex: Reader = {
  name: 'codex',
  label: 'Codex',
  hint: 'move it with CODEX_HOME or --path codex=<folder>.',
  defaultPaths(platform, env, home) {
    const { join } = platform === 'win32' ? win32 : posix;
    return [join(env.CODEX_HOME || join(home, '.codex'), 'sessions')];
  },
  async *read(dir, report, since) {
    for await (const file of jsonlFiles(dir, since)) {
      report.files++;
      let session: string | undefined;
      let project: string | undefined;
      let provider = 'openai';
      let model: string | undefined;
      let last = { input: 0, cached: 0, output: 0 };
      for await (const rec of jsonlRecords(file, report)) {
        const p = rec.payload;
        if (!p || typeof p !== 'object' || typeof rec.timestamp !== 'string') continue;
        const at = new Date(rec.timestamp);
        if (Number.isNaN(at.getTime())) continue;
        if (rec.type === 'session_meta') {
          if (typeof p.id === 'string') session = hashId('codex', p.id);
          if (typeof p.cwd === 'string') project = hashProject(p.cwd);
          if (typeof p.model_provider === 'string') provider = p.model_provider;
          continue;
        }
        if (rec.type === 'turn_context') {
          if (typeof p.model === 'string') model = p.model;
          continue;
        }
        if (!session) continue;
        const base = { source: 'codex' as const, session, at, project };
        if (rec.type === 'event_msg' && p.type === 'user_message') {
          yield { ...base, kind: 'prompt' };
        } else if (rec.type === 'event_msg' && p.type === 'agent_message') {
          yield { ...base, kind: 'reply', model, provider };
        } else if (rec.type === 'event_msg' && p.type === 'token_count') {
          const t = p.info?.total_token_usage;
          if (!t) continue;
          const now = { input: num(t.input_tokens), cached: num(t.cached_input_tokens), output: num(t.output_tokens) };
          const d = { input: Math.max(0, now.input - last.input), cached: Math.max(0, now.cached - last.cached), output: Math.max(0, now.output - last.output) };
          last = now;
          if (d.input || d.cached || d.output) {
            yield { ...base, kind: 'activity', model, provider, tokens: { input: Math.max(0, d.input - d.cached), output: d.output, cacheRead: d.cached, cacheWrite: 0 } };
          }
        } else if (rec.type === 'response_item' && p.type === 'function_call' && typeof p.name === 'string') {
          yield { ...base, kind: 'activity', tools: [p.name], lines: callLines(p.name, p.arguments) };
        }
      }
    }
  },
};
