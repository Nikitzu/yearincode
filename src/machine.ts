import { createHash } from 'node:crypto';
import { hostname } from 'node:os';

const PLATFORM: Record<string, string> = { darwin: 'mac', win32: 'windows' };

export function defaultMachineName(host = hostname(), platform = process.platform): string {
  const kind = PLATFORM[platform] ?? 'linux';
  return `${kind}-${createHash('sha256').update(host).digest('hex').slice(0, 4)}`;
}
