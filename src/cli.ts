import { parseArgs } from 'node:util';
import pkg from '../package.json' with { type: 'json' };
import { collectStats, writeStats, yearsWithData } from './export.js';
import { parseOverrides } from './collect/paths.js';
import { sourcesReport } from './collect/sources-report.js';
import { defaultMachineName } from './machine.js';
import { demoStats } from './demo.js';
import { checkFfmpeg } from './render/encode.js';
import { renderVideo } from './render/render.js';
import { buildPage } from './slides/page.js';
import type { MachineStats } from './stats/schema.js';
import { loadStatsInputs } from './merge.js';
import { readConfig } from './config.js';
import { setup } from './setup.js';
import { summarize } from './stats/summarize.js';
import { story } from './story.js';
import { loadTheme } from './themes/load.js';
import { newTheme, previewTheme } from './themes/cli.js';

const USAGE = `yearincode ${pkg.version}

Usage:
  yearincode                 make your video
  yearincode export          write this machine's stats file
  yearincode setup           choose: this machine only, or several machines
  yearincode render <files or folder>  one video from one or more machines
  yearincode sources         show where your session data is looked for
  yearincode --demo          make a video from made-up data
  yearincode theme new <name> --from <theme>   start your own theme
  yearincode theme preview <theme>             one image per slide, in seconds

Options:
  --year <year>              the year to wrap (default: this year)
  --path <source>=<folder>   read a source from another folder
  --to <folder>              where export writes the stats file (default: here)
  --name <name>              machine name in the stats file
  --out <file>               where to write the video
  --chrome <path>            use this Chrome instead of downloading one
  --theme <name|file>        editorial, duotone, glass, phosphor, paper, or your theme file
`;

async function makeVideo(files: MachineStats[], out: string | undefined, chrome: string | undefined, themeSpec = 'editorial'): Promise<void> {
  const theme = await loadTheme(themeSpec);
  checkFfmpeg();
  const data = story(summarize(files));
  const target = out ?? `year-in-code-${data.year}.mp4`;
  let last = -1;
  await renderVideo(buildPage(data, theme), target, {
    chrome,
    progress: (done, total) => {
      const pct = Math.floor((done / total) * 10) * 10;
      if (pct !== last && process.stderr.isTTY) process.stderr.write(`\r  drawing frames ${pct}%`);
      last = pct;
    },
  });
  if (process.stderr.isTTY) process.stderr.write('\n');
  console.log(`wrote ${target}`);
}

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
      out: { type: 'string' },
      demo: { type: 'boolean' },
      chrome: { type: 'string' },
      theme: { type: 'string' },
      from: { type: 'string' },
      machines: { type: 'string' },
      folder: { type: 'string' },
    },
    allowPositionals: true,
  });
  if (values.version) {
    console.log(pkg.version);
    return 0;
  }
  const command = positionals[0];
  if (command === 'setup') {
    await setup({ machines: values.machines, folder: values.folder });
    return 0;
  }
  if (command === 'export') {
    const year = values.year ? Number(values.year) : new Date().getFullYear();
    if (!Number.isInteger(year)) throw new Error('--year must be a year, like 2026');
    const machine = values.name ?? defaultMachineName();
    const { stats, reports } = await collectStats({ year, machine, overrides: parseOverrides(values.path) });
    for (const { source, dir, report } of reports) {
      if (!dir) console.error(`  - ${source}: not found (run "yearincode sources")`);
      else console.error(`  - ${source}: ${report.files} files${report.skippedLines ? `, skipped ${report.skippedLines} unreadable lines` : ''}`);
    }
    if (!stats.sessions.length) {
      const years = await yearsWithData(parseOverrides(values.path));
      throw new Error(`no prompts in ${year}. ${years.length ? `Years with data: ${years.join(', ')}. Use --year.` : 'No session data found at all; run "yearincode sources".'}`);
    }
    const path = await writeStats(stats, values.to ?? readConfig()?.folder ?? '.');
    console.log(`wrote ${path} (${stats.sessions.length} sessions in ${year})`);
    return 0;
  }
  if (command === 'sources') {
    console.log(await sourcesReport(parseOverrides(values.path)));
    return 0;
  }
  if (command === 'theme') {
    const [, sub, arg] = positionals;
    if (sub === 'new' && arg) {
      console.log(`wrote ${await newTheme(arg, values.from ?? 'editorial', values.to ?? '.')}`);
      return 0;
    }
    if (sub === 'preview' && arg) {
      const theme = await loadTheme(arg);
      const dir = values.to ?? `${theme.name.toLowerCase().replace(/\W+/g, '-')}-preview`;
      const files = await previewTheme(arg, dir, values.chrome);
      console.log(`wrote ${files.length} images to ${dir}`);
      return 0;
    }
    throw new Error('usage: yearincode theme new <name> --from <theme>, or yearincode theme preview <theme>');
  }
  if (values.demo) {
    await makeVideo([demoStats()], values.out, values.chrome, values.theme);
    return 0;
  }
  if (command === 'render') {
    const files = positionals.slice(1);
    if (!files.length) throw new Error('render needs .yic.json files or a folder that holds them');
    await makeVideo(await loadStatsInputs(files), values.out, values.chrome, values.theme);
    return 0;
  }
  if (command === undefined && !values.help) {
    const config = readConfig() ?? (await setup({ machines: values.machines, folder: values.folder }));
    const year = values.year ? Number(values.year) : new Date().getFullYear();
    const machine = values.name ?? defaultMachineName();
    const { stats } = await collectStats({ year, machine, overrides: parseOverrides(values.path) });
    if (config.machines === 'one') {
      if (!stats.sessions.length) throw new Error(`no prompts in ${year} on this machine; run "yearincode sources"`);
      await makeVideo([stats], values.out, values.chrome, values.theme);
      return 0;
    }
    const path = await writeStats(stats, config.folder!);
    console.log(`updated ${path}`);
    const all = await loadStatsInputs([config.folder!]);
    console.log(`making one video from ${all.length} machine${all.length === 1 ? '' : 's'}: ${all.map((f) => f.machine).join(', ')}`);
    await makeVideo(all, values.out, values.chrome, values.theme);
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
