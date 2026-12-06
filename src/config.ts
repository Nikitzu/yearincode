import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export interface Config {
  machines: 'one' | 'several';
  folder?: string;
}

export function configDir(env = process.env, platform = process.platform, home = homedir()): string {
  if (env.YEARINCODE_CONFIG_DIR) return env.YEARINCODE_CONFIG_DIR;
  if (platform === 'darwin') return join(home, 'Library', 'Application Support', 'yearincode');
  if (platform === 'win32') return join(env.APPDATA || join(home, 'AppData', 'Roaming'), 'yearincode');
  return join(env.XDG_CONFIG_HOME || join(home, '.config'), 'yearincode');
}

export function readConfig(): Config | undefined {
  const file = join(configDir(), 'config.json');
  if (!existsSync(file)) return undefined;
  const c = JSON.parse(readFileSync(file, 'utf8'));
  if (c?.machines === 'one') return { machines: 'one' };
  if (c?.machines === 'several' && typeof c.folder === 'string') return { machines: 'several', folder: c.folder };
  return undefined;
}

export function saveConfig(c: Config): string {
  const dir = configDir();
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'config.json');
  writeFileSync(file, JSON.stringify(c, null, 2) + '\n');
  return file;
}
