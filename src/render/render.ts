import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import type { Page as BuiltPage } from '../slides/page.js';
import { FPS, HEIGHT, WIDTH } from '../slides/layout.js';
import { findChrome } from './chrome.js';
import { startEncoder } from './encode.js';

export interface TextBox { text: string; size: number; left: number; right: number; top: number; bottom: number }

export interface OpenPage {
  duration: number;
  holdTimes: number[];
  frame(t: number): Promise<Buffer>;
  textBoxes(t: number): Promise<TextBox[]>;
  close(): Promise<void>;
}

export async function openPage(built: BuiltPage, opts: { chrome?: string } = {}): Promise<OpenPage> {
  const chrome = await findChrome({ chrome: opts.chrome });
  const browser = await puppeteer.launch({
    executablePath: chrome.executablePath,
    headless: chrome.headless,
    args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--hide-scrollbars', '--disable-lcd-text', '--disable-background-networking', '--disable-component-update', '--disable-domain-reliability', '--disable-sync', '--no-pings', '--metrics-recording-only'],
  });
  const dir = await mkdtemp(join(tmpdir(), 'yearincode-'));
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    const file = join(dir, 'video.html');
    await writeFile(file, built.html);
    await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
    await page.evaluate(() => (window as any).__ready);
    const seek = (t: number) => page.evaluate((x) => (window as any).__seek(x), t);
    return {
      duration: built.duration,
      holdTimes: built.holdTimes,
      async frame(t) {
        await seek(t);
        return Buffer.from(await page.screenshot({ type: 'png', optimizeForSpeed: true }));
      },
      async textBoxes(t) {
        await seek(t);
        return page.evaluate(() => {
          const out: any[] = [];
          for (const el of document.querySelectorAll('section *')) {
            const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
            if (!own) continue;
            const r = el.getBoundingClientRect();
            if (!r.width || getComputedStyle(el.closest('section')!).display === 'none') continue;
            out.push({ text: el.textContent!.trim().slice(0, 40), size: parseFloat(getComputedStyle(el).fontSize), left: r.left, right: r.right, top: r.top, bottom: r.bottom });
          }
          return out;
        });
      },
      async close() {
        await browser.close();
        await rm(dir, { recursive: true, force: true });
      },
    };
  } catch (err) {
    await browser.close();
    await rm(dir, { recursive: true, force: true });
    throw err;
  }
}

export async function renderVideo(built: BuiltPage, out: string, opts: { chrome?: string; progress?: (done: number, total: number) => void } = {}): Promise<void> {
  const page = await openPage(built, opts);
  const encoder = startEncoder(out);
  const total = Math.round(built.duration * FPS);
  try {
    for (let i = 0; i < total; i++) {
      await encoder.write(await page.frame(i / FPS));
      opts.progress?.(i + 1, total);
    }
    await encoder.finish();
  } finally {
    await page.close();
  }
}
