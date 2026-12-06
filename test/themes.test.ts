import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadTheme, contrast } from '../src/themes/load.js';
import { buildPage } from '../src/slides/page.js';
import { story } from '../src/story.js';
import { summarize } from '../src/stats/summarize.js';
import { demoStats } from '../src/demo.js';

const dir = () => mkdtempSync(join(tmpdir(), 'yic-theme-'));
const put = (d: string, name: string, value: unknown) => {
  const p = join(d, name);
  writeFileSync(p, JSON.stringify(value));
  return p;
};

test('themes: the built-in editorial theme loads by name', async () => {
  const t = await loadTheme('editorial');
  assert.equal(t.name, 'Warm Editorial');
  assert.equal(t.colors.accent.toLowerCase(), '#d9643a');
});

test('themes: extends fills every key the file leaves out', async () => {
  const t = await loadTheme(put(dir(), 'sunset.json', { name: 'Sunset', extends: 'editorial', colors: { accent: '#B4471F' } }));
  assert.equal(t.name, 'Sunset');
  assert.equal(t.colors.accent, '#B4471F');
  assert.equal(t.colors.background.toLowerCase(), '#f4ede4');
  assert.equal(t.motion, 'normal');
});

test('themes: an unknown key is refused by its full name', async () => {
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', colors: { backgrund: '#000000' } })), /colors\.backgrund/);
});

test('themes: a bad value is refused by field', async () => {
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', colors: { accent: 'orange' } })), /colors\.accent/);
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', background: { style: 'plaid' } })), /background\.style/);
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', motion: 'turbo' })), /motion/);
});

test('themes: text that is too faint for its background is refused', async () => {
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', colors: { text: '#E8E0D6' } })), /colors\.text.*colors\.background.*contrast/);
});

test('themes: a font file next to the theme is used, a missing one is refused', async () => {
  const d = dir();
  copyFileSync('fonts/eb-garamond-latin-500-italic.woff2', join(d, 'My-Serif.woff2'));
  const t = await loadTheme(put(d, 'ok.json', { extends: 'editorial', fonts: { display: './My-Serif.woff2' } }));
  assert.ok(t.fonts.display.file?.endsWith('My-Serif.woff2'));
  await assert.rejects(loadTheme(put(d, 'bad.json', { extends: 'editorial', fonts: { display: './Missing.woff2' } })), /fonts\.display.*Missing\.woff2/);
});

test('themes: a weight or style that is not bundled is refused with the ones that are', async () => {
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', fonts: { numbers: 'Inter Medium' } })), /fonts\.numbers.*Regular, Bold, ExtraBold, Black/);
  await assert.rejects(loadTheme(put(dir(), 'x.json', { extends: 'editorial', fonts: { body: 'JetBrains Mono Italic' } })), /fonts\.body/);
});

test('themes: contrast is computed like WCAG', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
});

test('themes: the page uses the theme colors', async () => {
  const t = await loadTheme(put(dir(), 'x.json', { extends: 'editorial', colors: { accent: '#C9572B' } }));
  const html = buildPage(story(summarize([demoStats()])), t).html;
  assert.match(html, /#C9572B/);
});
