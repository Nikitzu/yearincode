import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let cached: string | undefined;

export function packageRoot(): string {
  if (cached) return cached;
  let dir = dirname(fileURLToPath(import.meta.url));
  while (true) {
    const pkg = join(dir, 'package.json');
    if (existsSync(join(dir, 'fonts')) && existsSync(pkg) && JSON.parse(readFileSync(pkg, 'utf8')).name === 'yearincode') return (cached = dir);
    const up = dirname(dir);
    if (up === dir) throw new Error('cannot find the yearincode package folder');
    dir = up;
  }
}
