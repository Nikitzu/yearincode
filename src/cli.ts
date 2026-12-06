import { parseArgs } from 'node:util';
import pkg from '../package.json' with { type: 'json' };
import { collectStats, writeStats } from './export.js';
import { parseOverrides } from './collect/paths.js';
import { defaultMachineName } from './machine.js';

const USAGE = `yearincode ${pkg.version}

Usage:
  yearincode                 make your video
  yearincode export          write this machine's stats file
  yearincode render [files]  make a video from stats files
  yearincode sources         show where your session data is looked for
  yearincode --demo          make a video from made-up data

Options:
  --year <year>              the year to wrap (default: this year)
  --path <source>=<folder>   read a source from another folder
  --to <folder>              where export writes the stats file (default: here)
  --name <name>              machine name in the stats file
`;

export async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      version: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      year: { type: 'string' },
      path: { type: 'string', multiple: true },
      to: { type: 'string' },
      name: { type: 'string' },
    },
    allowPositionals: true,
  });
  if (values.version) {
    console.log(pkg.version);
    return 0;
  }
  const command = positionals[0];
  if (command === 'export') {
    const year = values.year ? Number(values.year) : new Date().getFullYear();
    if (!Number.isInteger(year)) throw new Error('--year must be a year, like 2026');
    const machine = values.name ?? defaultMachineName();
    const { stats, reports } = await collectStats({ year, machine, overrides: parseOverrides(values.path) });
    for (const { source, dir, report } of reports) {
      if (!dir) console.error(`  - ${source}: not found (run "yearincode sources")`);
      else console.error(`  - ${source}: ${report.files} files${report.skippedLines ? `, skipped ${report.skippedLines} unreadable lines` : ''}`);
    }
    const path = await writeStats(stats, values.to ?? '.');
    console.log(`wrote ${path} (${stats.sessions.length} sessions in ${year})`);
    return 0;
  }
  console.log(USAGE);
  return 0;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (err) {
  console.error(`yearincode: ${(err as Error).message}`);
  process.exitCode = 1;
}
