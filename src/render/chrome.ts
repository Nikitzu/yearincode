import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Browser, computeExecutablePath, detectBrowserPlatform, getInstalledBrowsers, install, resolveBuildId } from '@puppeteer/browsers';

export function cacheDir(env = process.env, platform = process.platform, home = homedir()): string {
  if (platform === 'darwin') return join(home, 'Library', 'Caches', 'yearincode');
  if (platform === 'win32') return join(env.LOCALAPPDATA || join(home, 'AppData', 'Local'), 'yearincode', 'Cache');
  return join(env.XDG_CACHE_HOME || join(home, '.cache'), 'yearincode');
}

export interface ChromeChoice {
  executablePath: string;
  headless: true | 'shell';
}

export async function findChrome(opts: { chrome?: string; say?: (msg: string) => void } = {}): Promise<ChromeChoice> {
  const say = opts.say ?? ((m: string) => console.error(m));
  if (opts.chrome) {
    if (!existsSync(opts.chrome)) throw new Error(`--chrome: no file at ${opts.chrome}`);
    return { executablePath: opts.chrome, headless: true };
  }
  const dir = join(cacheDir(), 'chrome');
  const installed = (await getInstalledBrowsers({ cacheDir: dir })).find((b) => b.browser === Browser.CHROMEHEADLESSSHELL);
  if (installed) return { executablePath: installed.executablePath, headless: 'shell' };
  const platform = detectBrowserPlatform();
  if (!platform) throw new Error('this platform is not supported by Chrome; pass --chrome <path to Chrome>');
  const buildId = await resolveBuildId(Browser.CHROMEHEADLESSSHELL, platform, 'stable');
  say(`yearincode needs a headless Chrome to draw the video. Downloading chrome-headless-shell ${buildId} (about 100 MB) into ${dir}, once.`);
  await install({ browser: Browser.CHROMEHEADLESSSHELL, buildId, cacheDir: dir, platform });
  return { executablePath: computeExecutablePath({ browser: Browser.CHROMEHEADLESSSHELL, buildId, cacheDir: dir, platform }), headless: 'shell' };
}
