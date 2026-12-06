import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { saveConfig, type Config } from './config.js';
import { detectSyncedFolders } from './sync/folder.js';

export async function setup(flags: { machines?: string; folder?: string }): Promise<Config> {
  let config: Config;
  if (flags.machines === 'one') config = { machines: 'one' };
  else if (flags.machines === 'several' && flags.folder) config = { machines: 'several', folder: resolve(flags.folder) };
  else if (flags.machines && flags.machines !== 'several') throw new Error('--machines must be "one" or "several"');
  else if (!process.stdin.isTTY) throw new Error('first run: choose with --machines one, or --machines several --folder <shared folder>');
  else config = await ask();
  if (config.folder) mkdirSync(config.folder, { recursive: true });
  saveConfig(config);
  console.log(config.machines === 'one' ? 'Saved: this machine only.' : `Saved: several machines, stats collected in ${config.folder}`);
  return config;
}

async function ask(): Promise<Config> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('Do you use Claude on more than one computer?');
    console.log('  1  Just this one');
    console.log('  2  Several: each computer adds its stats to a shared folder, and one video covers them all');
    const choice = (await rl.question('Choose 1 or 2: ')).trim();
    if (choice !== '2') return { machines: 'one' };
    const synced = detectSyncedFolders(homedir(), process.platform, process.env);
    console.log('\nWhere should the stats files be collected? Use a folder every computer can reach.');
    synced.forEach((f, i) => console.log(`  ${i + 1}  ${f.name}: ${f.path}`));
    console.log(`  ${synced.length + 1}  Another folder (type its path). Copying files by hand, AirDrop or a USB stick works too.`);
    const answer = (await rl.question('Choose a number or type a path: ')).trim();
    const picked = synced[Number(answer) - 1]?.path;
    const folder = picked ?? (answer && !/^\d+$/.test(answer) ? answer : (await rl.question('Folder path: ')).trim());
    if (!folder) throw new Error('no folder given');
    return { machines: 'several', folder: resolve(folder) };
  } finally {
    rl.close();
  }
}
