import { posix, win32 } from 'node:path';
import type { Event, Reader } from '../events.js';
import { hashId, hashProject } from '../stats/hash.js';
import { jsonlFiles, jsonlRecords } from './jsonl.js';

function isTypedPrompt(rec: Record<string, any>): boolean {
  if (rec.type !== 'user' || rec.isMeta || rec.isSidechain || rec.isCompactSummary || rec.isVisibleInTranscriptOnly) return false;
  const content = rec.message?.content;
  if (typeof content === 'string') return !content.startsWith('<');
  return Array.isArray(content) && content.some((c: any) => c?.type === 'text' && typeof c.text === 'string' && !c.text.startsWith('<'));
}

function patchLines(result: any): { added: number; removed: number } | undefined {
  const hunks = result?.structuredPatch;
  if (result?.type === 'create' && typeof result.content === 'string' && (!Array.isArray(hunks) || hunks.length === 0)) {
    return { added: result.content.split('\n').length, removed: 0 };
  }
  if (!Array.isArray(hunks)) return undefined;
  let added = 0;
  let removed = 0;
  for (const hunk of hunks) {
    for (const line of hunk?.lines ?? []) {
      if (typeof line !== 'string') continue;
      if (line.startsWith('+')) added++;
      else if (line.startsWith('-')) removed++;
    }
  }
  return { added, removed };
}

export async function* readClaudeCodeLike(dir: string, report: Parameters<Reader['read']>[1], since: Date | undefined, sourceFor: (entrypoint: string | undefined) => Event['source']): AsyncGenerator<Event> {
  for await (const file of jsonlFiles(dir, since)) {
    report.files++;
    const seenReplies = new Set<string>();
    let entrypoint: string | undefined;
    for await (const rec of jsonlRecords(file, report)) {
      if (typeof rec.sessionId !== 'string' || typeof rec.timestamp !== 'string') continue;
      const at = new Date(rec.timestamp);
      if (Number.isNaN(at.getTime())) continue;
      if (typeof rec.entrypoint === 'string') entrypoint ??= rec.entrypoint;
      const base = {
        source: sourceFor(entrypoint),
        session: hashId('claude-code', rec.sessionId),
        at,
        project: typeof rec.cwd === 'string' ? hashProject(rec.cwd) : undefined,
      };
      if (rec.type === 'pr-link') {
        if (typeof rec.prUrl === 'string') yield { ...base, kind: 'pr', pr: hashProject('pr\0' + rec.prUrl) };
      } else if (isTypedPrompt(rec)) {
        yield { ...base, kind: 'prompt' };
      } else if (rec.type === 'user') {
        const lines = patchLines(rec.toolUseResult);
        if (lines && (lines.added || lines.removed)) yield { ...base, kind: 'activity', lines };
      } else if (rec.type === 'assistant' && rec.message) {
        const m = rec.message;
        const content = Array.isArray(m.content) ? m.content : [];
        const tools = content.filter((c: any) => c?.type === 'tool_use' && typeof c.name === 'string').map((c: any) => c.name as string);
        const key = typeof m.id === 'string' ? m.id : rec.uuid;
        const first = !seenReplies.has(key);
        seenReplies.add(key);
        const u = m.usage ?? {};
        const model = typeof m.model === 'string' && !m.model.startsWith('<') ? m.model : undefined;
        yield {
          ...base,
          kind: first && !rec.isSidechain && model ? 'reply' : 'activity',
          model,
          tools,
          tokens: first
            ? { input: num(u.input_tokens), output: num(u.output_tokens), cacheRead: num(u.cache_read_input_tokens), cacheWrite: num(u.cache_creation_input_tokens) }
            : undefined,
        };
      }
    }
  }
}

export const claudeCode: Reader = {
  name: 'claude-code',
  label: 'Claude Code',
  hint: 'covers the terminal, IDE extensions, the desktop app and other apps that run Claude Code. Move it with CLAUDE_CONFIG_DIR or --path claude-code=<folder>.',
  defaultPaths(platform, env, home) {
    const { join } = platform === 'win32' ? win32 : posix;
    return [join(env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects')];
  },
  read(dir, report, since) {
    return readClaudeCodeLike(dir, report, since, (entrypoint) => (entrypoint && entrypoint !== 'cli' ? 'claude-code-sdk' : 'claude-code'));
  },
};

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
