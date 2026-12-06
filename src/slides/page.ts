import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageRoot } from '../pkgroot.js';
import type { SlideData } from '../story.js';
import { FADE_SECONDS, HEIGHT, LAST_SLIDE_SECONDS, SAFE, SLIDE_SECONDS, WIDTH } from './layout.js';
import { intro } from './intro.js';
import { prompts } from './prompts.js';
import type { Slide } from './types.js';

export const SLIDES: Slide[] = [intro, prompts];

export interface Page {
  html: string;
  duration: number;
  holdTimes: number[];
}

const THEME = { background: '#F4EDE4', backgroundAlt: '#1F1A17', text: '#1F1A17', textAlt: '#F4EDE4', accent: '#D9643A' };
const FAMILIES: Record<string, string> = { inter: 'Inter', 'eb-garamond': 'EB Garamond', 'jetbrains-mono': 'JetBrains Mono' };

function fontFaces(): string {
  const dir = join(packageRoot(), 'fonts');
  return readdirSync(dir)
    .map((f) => f.match(/^(.*)-latin-(\d+)-(normal|italic)\.woff2$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => `@font-face{font-family:"${FAMILIES[m[1]] ?? m[1]}";src:url("${pathToFileURL(join(dir, m[0])).href}") format("woff2");font-weight:${m[2]};font-style:${m[3]};}`)
    .join('\n');
}

const RUNTIME = `
const Y = {
  clamp: (x) => Math.max(0, Math.min(1, x)),
  ease: (x) => 1 - Math.pow(1 - x, 3),
  fmt: (v) => Math.round(v).toLocaleString('en-US'),
  count(el, local, at, dur = 1.4) {
    const to = Number(el.dataset.to);
    el.textContent = Y.fmt(to * Y.ease(Y.clamp((local - at) / dur)));
  },
  rise(el, local, at, dy = 30, dur = 0.5) {
    const k = Y.ease(Y.clamp((local - at) / dur));
    el.style.opacity = String(k);
    el.style.transform = 'translateY(' + (dy * (1 - k)) + 'px)';
  },
};
`;

export function buildPage(data: SlideData, slides: Slide[] = SLIDES): Page {
  const starts = slides.map((_, i) => i * SLIDE_SECONDS);
  const durations = slides.map((_, i) => (i === slides.length - 1 ? LAST_SLIDE_SECONDS : SLIDE_SECONDS + FADE_SECONDS));
  const duration = starts[starts.length - 1] + LAST_SLIDE_SECONDS;
  const sections = slides
    .map((s, i) => `<section id="${s.id}" class="slide ${s.dark ? 'dark' : 'light'}" style="z-index:${i + 1}">
  <div class="bg"></div>
  <div class="hdr">Year in code · ${data.year}</div><div class="num">${i + 1}/${slides.length}</div>
  <div class="body" id="${s.id}-body">${s.html(data)}</div>
</section>`)
    .join('\n');
  const seekers = slides
    .map((s, i) => `{ el: document.getElementById('${s.id}'), start: ${starts[i]}, dur: ${durations[i]}, first: ${i === 0}, seek: function (local, $, Y) {${s.browserSeekBody}\n} }`)
    .join(',\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaces()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:${THEME.background}}
.slide{position:absolute;inset:0;display:none;font-family:Inter,sans-serif;font-variant-numeric:tabular-nums}
.slide .bg{position:absolute;inset:0}
.light{color:${THEME.text}} .light .bg{background:${THEME.background}}
.dark{color:${THEME.textAlt}} .dark .bg{background:${THEME.backgroundAlt}}
.hdr,.num{position:absolute;top:${SAFE.top + 22}px;font-size:28px;letter-spacing:4px;text-transform:uppercase}
.hdr{left:${SAFE.left}px} .num{right:${WIDTH - SAFE.right}px;letter-spacing:0}
.body{position:absolute;left:${SAFE.left}px;right:${WIDTH - SAFE.right}px;top:${SAFE.top + 112}px;bottom:${HEIGHT - SAFE.bottom + 40}px;display:flex;flex-direction:column;justify-content:center}
.serif{font-family:"EB Garamond",serif;font-style:italic;font-weight:400}
.l{font-size:72px}.xl{font-size:80px}
.title{font-size:100px;font-weight:900;letter-spacing:-4px;line-height:1.05}
.huge{font-size:250px;font-weight:900;letter-spacing:-10px;line-height:1}
.big{font-size:170px;font-weight:800;letter-spacing:-7px;line-height:1.05}
.sub{font-size:38px;margin-top:40px}
.accent{color:${THEME.accent}}
</style></head><body>
${sections}
<script>
${RUNTIME}
const SLIDES = [${seekers}];
window.__seek = (t) => {
  for (const s of SLIDES) {
    const local = t - s.start;
    const on = local >= 0 && local < s.dur;
    s.el.style.display = on ? 'block' : 'none';
    if (!on) continue;
    const $ = (sel) => s.el.querySelector(sel);
    $('.bg').style.opacity = String(s.first ? 1 : Y.clamp(local / ${FADE_SECONDS}));
    const content = s.first ? 1 : Y.clamp((local - 0.35) / 0.3);
    $('.body').style.opacity = String(content);
    $('.hdr').style.opacity = $('.num').style.opacity = String(content * 0.55);
    s.seek(local, $, Y);
  }
};
window.__ready = document.fonts.ready.then(() => Promise.all(['400 40px Inter', '700 40px Inter', '800 40px Inter', '900 40px Inter', 'italic 400 40px "EB Garamond"'].map((f) => document.fonts.load(f))));
</script></body></html>`;
  return { html, duration, holdTimes: starts.map((s) => s + 4.0) };
}
