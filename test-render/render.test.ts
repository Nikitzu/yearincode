import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openPage } from '../src/render/render.js';
import { buildPage } from '../src/slides/page.js';
import { story } from '../src/story.js';
import { summarize } from '../src/stats/summarize.js';
import { demoStats } from '../src/demo.js';
import { SAFE } from '../src/slides/layout.js';
import { loadTheme } from '../src/themes/load.js';

const theme = await loadTheme('editorial');

const data = story(summarize([demoStats()]));

test('render: demo video is 1080x1920, 30 fps, silent', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'yic-r-')), 'demo.mp4');
  execFileSync(process.execPath, ['dist/cli.js', '--demo', '--out', out], { stdio: 'inherit' });
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', out], { encoding: 'utf8' }));
  assert.deepEqual(probe.streams.map((s: any) => s.codec_type), ['video']);
  assert.equal(probe.streams[0].width, 1080);
  assert.equal(probe.streams[0].height, 1920);
  assert.equal(probe.streams[0].r_frame_rate, '30/1');
});

test('render: the same frame twice is byte-identical', async () => {
  const page = await openPage(buildPage(data, theme));
  try {
    const a = await page.frame(2.0);
    const b = await page.frame(2.0);
    assert.ok(a.equals(b));
  } finally {
    await page.close();
  }
});

test('layout: every text box is inside the safe area and at least 28 px', async () => {
  const page = await openPage(buildPage(data, theme));
  try {
    for (const t of page.holdTimes) {
      const boxes = await page.textBoxes(t);
      assert.ok(boxes.length > 0, 'text at ' + t);
      for (const b of boxes) {
        assert.ok(b.size >= 28, `"${b.text}" is ${b.size}px at t=${t}`);
        assert.ok(b.left >= SAFE.left && b.right <= SAFE.right && b.top >= SAFE.top && b.bottom <= SAFE.bottom, `"${b.text}" outside safe area at t=${t}: ${JSON.stringify(b)}`);
      }
    }
  } finally {
    await page.close();
  }
});
