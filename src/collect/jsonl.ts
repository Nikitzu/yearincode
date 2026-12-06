import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type { ReadReport } from '../events.js';

export async function* jsonlFiles(dir: string, since?: Date): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* jsonlFiles(path, since);
    else if (entry.name.endsWith('.jsonl') && (!since || (await stat(path)).mtime >= since)) yield path;
  }
}

export async function* jsonlRecords(file: string, report: ReadReport): AsyncGenerator<Record<string, any>> {
  const lines = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    try {
      const value = JSON.parse(line);
      if (value && typeof value === 'object') yield value;
      else report.skippedLines++;
    } catch {
      report.skippedLines++;
    }
  }
}
