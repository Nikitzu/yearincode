import { stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { jsonlFiles } from './jsonl.js';
import { READERS } from './paths.js';
import { readClaudeExport } from './claude-export.js';

const day = (d: Date) => d.toISOString().slice(0, 10);

export async function sourcesReport(overrides: Record<string, string>, claudeExport?: string, env = process.env, platform = process.platform, home = homedir()): Promise<string> {
  const lines: string[] = [];
  for (const r of READERS) {
    const candidates = overrides[r.name] ? [overrides[r.name]] : r.defaultPaths(platform, env, home);
    let found: string | undefined;
    let files = 0;
    let first: Date | undefined;
    let last: Date | undefined;
    let unit = 'log file';
    for (const dir of candidates) {
      if (r.survey) {
        const s = await r.survey(dir).catch(() => undefined);
        if (s) {
          found = dir;
          files = s.count;
          unit = s.unit;
          first = s.first;
          last = s.last;
          break;
        }
        continue;
      }
      try {
        for await (const f of jsonlFiles(dir)) {
          files++;
          const m = (await stat(f)).mtime;
          if (!first || m < first) first = m;
          if (!last || m > last) last = m;
        }
        found = dir;
        break;
      } catch {
        continue;
      }
    }
    if (found && files === 0) lines.push(`? ${r.label.padEnd(12)} ${found}   folder found, but no session logs in it`);
    else if (found) lines.push(`✓ ${r.label.padEnd(12)} ${found}   ${files} ${unit}${files === 1 ? '' : 's'}${first ? `, ${day(first)} to ${day(last!)}` : ''}`);
    else lines.push(`✗ ${r.label.padEnd(12)} not found, looked in ${candidates.join(', ')}`);
    lines.push(`  ${r.hint}`);
  }
  if (claudeExport) {
    const report = { skippedLines: 0, files: 0 };
    const chats = new Set<string>();
    try {
      for await (const e of readClaudeExport(claudeExport, report)) chats.add(e.session);
      lines.push(`✓ ${'Claude app'.padEnd(12)} ${claudeExport}   ${chats.size} conversations`);
    } catch (err) {
      lines.push(`✗ ${'Claude app'.padEnd(12)} ${(err as Error).message}`);
    }
  } else {
    lines.push('✗ Claude app   not given: in the Claude app open Settings → Privacy → Export data, then pass --claude-export <zip>');
  }
  return lines.join('\n');
}
