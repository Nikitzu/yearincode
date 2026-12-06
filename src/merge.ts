import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { validateStats, type MachineStats } from './stats/schema.js';

export async function loadStatsInputs(inputs: string[]): Promise<MachineStats[]> {
  const files: string[] = [];
  for (const input of inputs) {
    if ((await stat(input)).isDirectory()) {
      const found = (await readdir(input)).filter((f) => f.endsWith('.yic.json')).sort();
      if (!found.length) throw new Error(`no .yic.json files in ${input}. Run "yearincode export" on each machine first.`);
      files.push(...found.map((f) => join(input, f)));
    } else {
      files.push(input);
    }
  }
  const stats = await Promise.all(files.map(async (f) => validateStats(JSON.parse(await readFile(f, 'utf8')), f)));
  const years = [...new Set(stats.map((s) => s.year))];
  if (years.length > 1) throw new Error(`these stats files are from different years (${years.join(', ')}); export them all with the same --year`);
  return stats;
}
