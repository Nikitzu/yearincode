import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface SyncedFolder {
  name: string;
  path: string;
}

function firstMatch(dir: string, prefix: string, sub = ''): string | undefined {
  if (!existsSync(dir)) return undefined;
  const hit = readdirSync(dir).find((d) => d.startsWith(prefix));
  return hit ? join(dir, hit, sub) : undefined;
}

export function detectSyncedFolders(home: string, platform: NodeJS.Platform, env: NodeJS.ProcessEnv): SyncedFolder[] {
  const cloud = join(home, 'Library', 'CloudStorage');
  const candidates: [string, (string | undefined)[]][] = [
    ['iCloud Drive', [platform === 'darwin' ? join(home, 'Library', 'Mobile Documents', 'com~apple~CloudDocs') : undefined, platform === 'win32' ? join(home, 'iCloudDrive') : undefined]],
    ['Dropbox', [firstMatch(cloud, 'Dropbox'), join(home, 'Dropbox')]],
    ['Google Drive', [firstMatch(cloud, 'GoogleDrive-', 'My Drive'), join(home, 'Google Drive'), join(home, 'My Drive')]],
    ['OneDrive', [firstMatch(cloud, 'OneDrive'), env.OneDrive, join(home, 'OneDrive')]],
    ['Syncthing', [join(home, 'Sync')]],
  ];
  const out: SyncedFolder[] = [];
  for (const [name, paths] of candidates) {
    const hit = paths.find((p): p is string => !!p && existsSync(p));
    if (hit) out.push({ name, path: join(hit, 'yearincode') });
  }
  return out;
}
