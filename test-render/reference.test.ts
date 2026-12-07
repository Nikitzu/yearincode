import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openPage } from '../src/render/render.js';
import { buildPage } from '../src/slides/page.js';
import { SAFE } from '../src/slides/layout.js';
import { story } from '../src/story.js';
import { summarize } from '../src/stats/summarize.js';
import { demoStats } from '../src/demo.js';
import { builtinThemes, loadTheme } from '../src/themes/load.js';

const data = story(summarize([demoStats()]));
const REF = 'test/reference';
const update = process.env.UPDATE_REFERENCES === '1';

function ssim(a: string, b: string): number {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', a, '-i', b, '-lavfi', 'ssim', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = r.stderr.match(/All:([0-9.]+)/);
  if (!m) throw new Error('no SSIM in ffmpeg output: ' + r.stderr.slice(-300));
  return Number(m[1]);
}

test('reference: there are five built-in themes', () => {
  assert.deepEqual(builtinThemes(), ['editorial', 'duotone', 'glass', 'phosphor', 'paper']);
});

for (const name of ['editorial', 'duotone', 'glass', 'phosphor', 'paper']) {
  test(`reference: ${name} keeps text readable and matches its reference frame`, async () => {
    const theme = await loadTheme(name);
    const page = await openPage(buildPage(data, theme));
    try {
      for (const t of page.holdTimes) {
        for (const b of await page.textBoxes(t)) {
          assert.ok(b.size >= 28, `${name}: "${b.text}" is ${b.size}px at t=${t}`);
          assert.ok(b.left >= SAFE.left - 0.5 && b.right <= SAFE.right + 0.5 && b.top >= SAFE.top - 0.5 && b.bottom <= SAFE.bottom + 0.5, `${name}: "${b.text}" outside the safe area at t=${t}: ${JSON.stringify(b)}`);
        }
      }
      const full = join(mkdtempSync(join(tmpdir(), 'yic-ref-')), 'full.png');
      writeFileSync(full, await page.frame(44.5));
      const now = full.replace('full.png', 'now.png');
      spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', full, '-vf', 'scale=270:480', now]);
      const ref = join(REF, `${name}.png`);
      if (update || !existsSync(ref)) {
        mkdirSync(REF, { recursive: true });
        copyFileSync(now, ref);
        return;
      }
      const score = ssim(ref, now);
      assert.ok(score >= 0.97, `${name}: frame differs from ${ref} (SSIM ${score})`);
    } finally {
      await page.close();
    }
  });
}
