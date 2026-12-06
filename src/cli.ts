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
import { networkInterfaces, tmpdir } from 'node:os';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { newCode } from './sync/code.js';
import { sendStats, startCollector } from './sync/lan.js';
import { summarize } from './stats/summarize.js';
import { story } from './story.js';
import { loadTheme } from './themes/load.js';
import { newTheme, previewTheme } from './themes/cli.js';

const USAGE = `yearincode ${pkg.version}

Usage:
  yearincode                 make your video
  yearincode export          write this machine's stats file
  yearincode setup           choose: this machine only, or several machines
  yearincode collect         receive stats from your other computers on this network
  yearincode send <code>     send this computer's stats to a collector
  yearincode render <files or folder>  one video from one or more machines
  yearincode sources         show where your session data is looked for
  yearincode --demo          make a video from made-up data
  yearincode theme new <name> --from <theme>   start your own theme
  yearincode theme preview <theme>             one image per slide, in seconds

Options:
  --year <year>              the year to wrap (default: this year)
  --path <source>=<folder>   read a source from another folder
  --claude-export <zip>      add chats from a Claude app data export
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
      file: { type: 'string' },
      'claude-export': { type: 'string' },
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
    const { stats, reports } = await collectStats({ year, machine, overrides: parseOverrides(values.path), claudeExport: values['claude-export'] });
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
  if (command === 'collect') {
    const folder = values.to ?? readConfig()?.folder ?? '.';
    const code = newCode();
    const c = await startCollector({ code, folder });
    const ips = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => n!.address);
    console.log(`Collecting stats into ${folder} for 10 minutes.\n\nOn each other computer run:\n\n  yearincode send ${code}\n`);
    if (ips.length) console.log(`If it can't find this computer, add: --to ${ips[0]}:${c.port}\n`);
    console.log('Press Ctrl+C when every computer has sent. Then run: yearincode render ' + folder);
    c.on('received', (m: string) => console.log(`  received ${m}`));
    c.on('rejected', (why: string) => console.log(`  rejected an upload: ${why}`));
    process.on('SIGINT', () => c.close());
    await new Promise<void>((resolve) => c.on('closed', () => resolve()));
    return 0;
  }
  if (command === 'send') {
    const code = positionals.slice(1).join('-');
    if (!code) throw new Error('usage: yearincode send <code shown by yearincode collect>');
    let file = values.file;
    if (!file) {
      const year = values.year ? Number(values.year) : new Date().getFullYear();
      const { stats } = await collectStats({ year, machine: values.name ?? defaultMachineName(), overrides: parseOverrides(values.path), claudeExport: values['claude-export'] });
      file = await writeStats(stats, await mkdtemp(join(tmpdir(), 'yearincode-send-')));
    }
    await sendStats({ code, file, to: values.to });
    console.log('sent');
    return 0;
  }
  if (command === 'sources') {
    console.log(await sourcesReport(parseOverrides(values.path), values['claude-export']));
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
    const { stats } = await collectStats({ year, machine, overrides: parseOverrides(values.path), claudeExport: values['claude-export'] });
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
