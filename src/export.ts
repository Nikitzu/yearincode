import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Event, ReadReport } from './events.js';
import { READERS, resolveDir } from './collect/paths.js';
import { aggregate } from './stats/aggregate.js';
import { readClaudeExport } from './collect/claude-export.js';
import type { MachineStats } from './stats/schema.js';

export interface CollectResult {
  stats: MachineStats;
  reports: { source: string; dir?: string; report: ReadReport }[];
}

export async function yearsWithData(overrides: Record<string, string>): Promise<number[]> {
  const years = new Set<number>();
  for (const reader of READERS) {
    const dir = resolveDir(reader, overrides);
    if (!dir) continue;
    for await (const e of reader.read(dir, { skippedLines: 0, files: 0 })) if (e.kind === 'prompt') years.add(e.at.getFullYear());
  }
  return [...years].sort();
}

export async function collectStats(opts: { year: number; machine: string; overrides: Record<string, string>; claudeExport?: string }): Promise<CollectResult> {
  const events: Event[] = [];
  const reports: CollectResult['reports'] = [];
  for (const reader of READERS) {
    const dir = resolveDir(reader, opts.overrides);
    const report: ReadReport = { skippedLines: 0, files: 0 };
    reports.push({ source: reader.name, dir, report });
    if (!dir) continue;
    for await (const e of reader.read(dir, report, new Date(opts.year, 0, 1))) events.push(e);
  }
  if (opts.claudeExport) {
    const report: ReadReport = { skippedLines: 0, files: 0 };
    reports.push({ source: 'claude-app', dir: opts.claudeExport, report });
    for await (const e of readClaudeExport(opts.claudeExport, report)) events.push(e);
  }
  return { stats: aggregate(events, { year: opts.year, machine: opts.machine }), reports };
}

export async function writeStats(stats: MachineStats, folder: string): Promise<string> {
  await mkdir(folder, { recursive: true });
  const path = join(folder, `${stats.machine}.yic.json`);
  await writeFile(path, JSON.stringify(stats) + '\n');
  return path;
}
