import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageRoot } from '../pkgroot.js';
import type { SlideData } from '../story.js';
import { FADE_SECONDS, HEIGHT, LAST_SLIDE_SECONDS, SAFE, SLIDE_SECONDS, WIDTH } from './layout.js';
import { intro } from './intro.js';
import { prompts } from './prompts.js';
import { months } from './months.js';
import { lines } from './lines.js';
import { hours } from './hours.js';
import { streak } from './streak.js';
import { models } from './models.js';
import { tokens } from './tokens.js';
import { tools } from './tools.js';
import { moments } from './moments.js';
import { summary } from './summary.js';
import type { Slide } from './types.js';

export const SLIDES: Slide[] = [intro, prompts, months, lines, hours, streak, models, tokens, tools, moments, summary];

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
  back: (x) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  fmt: (v) => Math.round(v).toLocaleString('en-US'),
  count(el, local, at, dur = 1.4) {
    const to = Number(el.dataset.to);
    el.textContent = Y.fmt(to * Y.ease(Y.clamp((local - at) / dur))) + (el.dataset.suffix || '');
  },
  rise(el, local, at, dy = 30, dur = 0.5) {
    const k = Y.ease(Y.clamp((local - at) / dur));
    el.style.opacity = String(k);
    el.style.transform = 'translateY(' + (dy * (1 - k)) + 'px)';
  },
  rows(s, local) {
    s.querySelectorAll('.row').forEach((r, i) => {
      Y.rise(r, local, 0.4 + i * 0.15, 30, 0.45);
      r.querySelector('.fill').style.transform = 'scaleX(' + Y.ease(Y.clamp((local - 0.7 - i * 0.15) / 0.8)) + ')';
    });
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
    .map((s, i) => `{ el: document.getElementById('${s.id}'), start: ${starts[i]}, dur: ${durations[i]}, first: ${i === 0}, seek: function (local, $, Y, s) {${s.browserSeekBody}\n} }`)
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
.m{font-size:64px}.s{font-size:56px}
.mid{font-size:96px;font-weight:800;letter-spacing:-3px;line-height:1.1}
.strong{font-size:56px;font-weight:800;margin-top:40px}
.sub.tight{margin-top:12px}
.note{font-size:40px;margin-top:44px;line-height:1.3}
.chart{display:flex;align-items:flex-end;margin-top:50px}
.chart .bar{flex:1;border-radius:4px 4px 0 0;transform-origin:50% 100%;opacity:.35}
.light .chart .bar{background:${THEME.text}} .dark .chart .bar{background:${THEME.textAlt}}
.chart .bar.peak{background:${THEME.accent}}
.axis{display:flex;font-size:28px;margin-top:12px;opacity:.6}.axis>div{flex:1;text-align:center}
.axis.spread{justify-content:space-between}
.dots{display:flex;flex-wrap:wrap;gap:20px;width:640px;margin-top:20px}
.dot{width:46px;height:46px;border-radius:50%;background:${THEME.accent}}
.divider{margin-top:56px;padding-top:36px;border-top:3px solid currentColor}
.row{margin-top:30px}
.row-top{display:flex;align-items:baseline;gap:20px}
.rank{font-size:30px;font-weight:700;color:${THEME.accent};width:46px}
.row-name{flex:1;font-size:48px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row-val{font-size:36px;opacity:.75}
.track{height:12px;margin-top:12px;border-radius:6px;background:currentColor;opacity:1;position:relative}
.track::before{content:"";position:absolute;inset:0;border-radius:6px}
.light .track{background:rgba(31,26,23,.12)} .dark .track{background:rgba(244,237,228,.15)}
.fill{height:100%;background:${THEME.accent};border-radius:6px;transform-origin:0 50%}
.books{display:flex;align-items:flex-end;gap:8px;height:150px;margin-top:56px}
.book{width:38px;border-radius:3px;transform-origin:50% 100%;background:${THEME.textAlt}}
.book.hot{background:${THEME.accent};opacity:1 !important}
.card{margin-top:40px;padding-top:28px;border-top:2px solid currentColor}
.label{font-size:28px;letter-spacing:3px;text-transform:uppercase;opacity:.6}
.card-value{font-size:72px;font-weight:800;letter-spacing:-2px;line-height:1.15}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:32px 30px;margin-top:40px;border-top:3px solid currentColor;padding-top:32px}
.cell-v{font-size:72px;font-weight:800;letter-spacing:-2px}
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
    s.seek(local, $, Y, s.el);
  }
};
window.__ready = document.fonts.ready.then(() => Promise.all(['400 40px Inter', '700 40px Inter', '800 40px Inter', '900 40px Inter', 'italic 400 40px "EB Garamond"'].map((f) => document.fonts.load(f))));
</script></body></html>`;
  return { html, duration, holdTimes: starts.map((s) => s + 4.0) };
}
