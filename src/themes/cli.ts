import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { demoStats } from '../demo.js';
import { openPage } from '../render/render.js';
import { buildPage } from '../slides/page.js';
import { summarize } from '../stats/summarize.js';
import { story } from '../story.js';
import { loadTheme } from './load.js';

export async function newTheme(name: string, from: string, to: string): Promise<string> {
  if (!/^[\w-]{1,40}$/.test(name)) throw new Error('theme name: use letters, numbers, - or _');
  const target = join(to, `${name}.json`);
  if (existsSync(target)) throw new Error(`${target} already exists`);
  const t = await loadTheme(from);
  mkdirSync(to, { recursive: true });
  const fonts: Record<string, string> = {};
  for (const [k, f] of Object.entries(t.fonts)) {
    if (f.file) {
      const copy = join(to, basename(f.file));
      if (!existsSync(copy)) copyFileSync(f.file, copy);
      fonts[k] = './' + basename(f.file);
    } else {
      fonts[k] = f.spec;
    }
  }
  const file = { name, colors: t.colors, fonts, background: t.background, shapes: t.shapes, radius: t.radius, motion: t.motion, alternate: t.alternate };
  writeFileSync(target, JSON.stringify(file, null, 2) + '\n');
  return target;
}

export async function previewTheme(spec: string, to: string, chrome?: string): Promise<string[]> {
  const theme = await loadTheme(spec);
  const page = await openPage(buildPage(story(summarize([demoStats()])), theme), { chrome });
  mkdirSync(to, { recursive: true });
  const written: string[] = [];
  try {
    for (const [i, t] of page.holdTimes.entries()) {
      const path = join(to, `slide-${String(i + 1).padStart(2, '0')}.png`);
      writeFileSync(path, await page.frame(t));
      written.push(path);
    }
  } finally {
    await page.close();
  }
  return written;
}
