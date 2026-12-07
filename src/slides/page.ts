import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageRoot } from '../pkgroot.js';
import type { SlideData } from '../story.js';
import { FADE_SECONDS, HEIGHT, LAST_SLIDE_SECONDS, SAFE, SLIDE_SECONDS, WIDTH } from './layout.js';
import { intro } from './intro.js';
import { prompts } from './prompts.js';
import { agents } from './agents.js';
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
import type { Theme } from '../themes/schema.js';
import { backgroundCss, shapesHtml } from './decor.js';

export const SLIDES: Slide[] = [intro, prompts, agents, months, lines, hours, streak, models, tokens, tools, moments, summary];

export interface Page {
  html: string;
  duration: number;
  holdTimes: number[];
}

const FAMILIES: Record<string, string> = { inter: 'Inter', 'eb-garamond': 'EB Garamond', 'jetbrains-mono': 'JetBrains Mono' };

function fontFaces(theme: Theme): string {
  const dir = join(packageRoot(), 'fonts');
  const bundled = readdirSync(dir)
    .map((f) => f.match(/^(.*)-latin-(\d+)-(normal|italic)\.woff2$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => `@font-face{font-family:"${FAMILIES[m[1]] ?? m[1]}";src:url("${pathToFileURL(join(dir, m[0])).href}") format("woff2");font-weight:${m[2]};font-style:${m[3]};}`);
  const custom = Object.values(theme.fonts)
    .filter((f) => f.file)
    .map((f) => `@font-face{font-family:"${f.family}";src:url("${pathToFileURL(f.file!).href}") format("woff2");}`);
  return [...bundled, ...custom].join('\n');
}

const SPEED = { calm: 0.8, normal: 1, lively: 1.25 };
const font = (f: Theme['fonts'][keyof Theme['fonts']]) => `font-family:"${f.family}",sans-serif;font-weight:${f.weight};font-style:${f.style}`;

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

export function buildPage(data: SlideData, theme: Theme, slides: Slide[] = SLIDES): Page {
  const c = theme.colors;
  const dark = (i: number) => theme.alternate && i % 2 === 1;
  const starts = slides.map((_, i) => i * SLIDE_SECONDS);
  const durations = slides.map((_, i) => (i === slides.length - 1 ? LAST_SLIDE_SECONDS : SLIDE_SECONDS + FADE_SECONDS));
  const duration = starts[starts.length - 1] + LAST_SLIDE_SECONDS;
  const sections = slides
    .map((s, i) => `<section id="${s.id}" class="slide ${dark(i) ? 'dark' : 'light'}" style="z-index:${i + 1}">
  <div class="bg"></div>${shapesHtml(theme, i)}
  <div class="hdr">Year in code · ${data.year}</div><div class="num">${i + 1}/${slides.length}</div>
  <div class="body" id="${s.id}-body">${s.html(data)}</div>
</section>`)
    .join('\n');
  const seekers = slides
    .map((s, i) => `{ el: document.getElementById('${s.id}'), start: ${starts[i]}, dur: ${durations[i]}, first: ${i === 0}, seek: function (local, $, Y, s) {${s.browserSeekBody}\n} }`)
    .join(',\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaces(theme)}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:${c.background}}
.slide{position:absolute;inset:0;display:none;${font(theme.fonts.body)};font-variant-numeric:tabular-nums;--r:${theme.radius}px}
.slide .bg{position:absolute;inset:0}
.light{color:${c.text};--fg:${c.text};--base:${c.background};--accent:${c.accent}} .light .bg{${backgroundCss(theme, c.background)}}
.dark{color:${c.textAlt};--fg:${c.textAlt};--base:${c.backgroundAlt};--accent:${c.accentAlt}} .dark .bg{${backgroundCss(theme, c.backgroundAlt)}}
.hdr,.num,.label,.axis{color:${c.muted}} .dark .hdr,.dark .num,.dark .label,.dark .axis{color:color-mix(in srgb,${c.textAlt} 60%,transparent)}
.hdr,.num{position:absolute;top:${SAFE.top + 22}px;font-size:28px;letter-spacing:4px;text-transform:uppercase}
.hdr{left:${SAFE.left}px} .num{right:${WIDTH - SAFE.right}px;letter-spacing:0}
.body{position:absolute;left:${SAFE.left}px;right:${WIDTH - SAFE.right}px;top:${SAFE.top + 112}px;bottom:${HEIGHT - SAFE.bottom + 40}px;display:flex;flex-direction:column;justify-content:center}
.serif{${font(theme.fonts.display)}}
.big,.huge,.title,.mid,.cell-v,.card-value,.strong,.row-name{${font(theme.fonts.numbers)}}
.l{font-size:72px}.xl{font-size:80px}
.title{font-size:100px;letter-spacing:-4px;line-height:1.05}
.huge{font-size:250px;letter-spacing:-10px;line-height:1}
.big{font-size:170px;letter-spacing:-7px;line-height:1.05}
.sub{font-size:38px;margin-top:40px}
.accent{color:var(--accent)}
.m{font-size:64px}.s{font-size:56px}
.mid{font-size:96px;letter-spacing:-3px;line-height:1.1}
.strong{font-size:56px;margin-top:40px}
.sub.tight{margin-top:12px}
.note{font-size:40px;margin-top:44px;line-height:1.3}
.chart{display:flex;align-items:flex-end;margin-top:50px}
.chart .bar{flex:1;border-radius:var(--r) var(--r) 0 0;transform-origin:50% 100%;opacity:.35;background:var(--fg)}
.chart .bar.peak{background:var(--accent)}
.axis{display:flex;font-size:28px;margin-top:12px;opacity:.6}.axis>div{flex:1;text-align:center}
.axis.spread{justify-content:space-between}
.dots{display:flex;flex-wrap:wrap;gap:20px;width:640px;margin-top:20px}
.dot{width:46px;height:46px;border-radius:50%;background:var(--accent)}
.divider{margin-top:56px;padding-top:36px;border-top:3px solid currentColor}
.row{margin-top:30px}
.row-top{display:flex;align-items:baseline;gap:20px}
.rank{font-size:30px;font-weight:700;color:var(--accent);width:46px}
.row-name{flex:1;font-size:48px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row-val{font-size:36px;opacity:.75}
.track{height:12px;margin-top:12px;border-radius:min(var(--r),6px);background:color-mix(in srgb,var(--fg) 14%,transparent)}
.fill{height:100%;background:var(--accent);border-radius:min(var(--r),6px);transform-origin:0 50%}
.books{display:flex;align-items:flex-end;gap:8px;height:150px;margin-top:56px}
.book{width:38px;border-radius:min(var(--r),3px);transform-origin:50% 100%;background:var(--fg)}
.book.hot{background:var(--accent);opacity:1 !important}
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
    $('.hdr').style.opacity = $('.num').style.opacity = String(content);
    s.seek(local * ${SPEED[theme.motion]}, $, Y, s.el);
  }
};
const fit = () => {
  for (const el of document.querySelectorAll('.big,.huge,.title,.mid,.card-value,.cell-v')) {
    const section = el.closest('section');
    const shown = section.style.display;
    section.style.display = 'block';
    const keep = el.textContent;
    const counter = el.dataset.to ? el : el.querySelector('[data-to]');
    if (counter) counter.textContent = Y.fmt(Number(counter.dataset.to)) + (counter.dataset.suffix || '');
    const room = el.parentElement.clientWidth;
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > room && size > 28) { size *= 0.95; el.style.fontSize = size + 'px'; }
    if (counter) counter.textContent = counter === el ? keep : '0';
    section.style.display = shown;
  }
  for (const body of document.querySelectorAll('.body')) {
    const section = body.closest('section');
    const shown = section.style.display;
    section.style.display = 'block';
    const counters = [...body.querySelectorAll('[data-to]')];
    const keep = counters.map((c) => c.textContent);
    counters.forEach((c) => { c.textContent = Y.fmt(Number(c.dataset.to)) + (c.dataset.suffix || ''); });
    const shrinkable = [...body.querySelectorAll('.huge,.big,.title,.mid,.card-value,.cell-v,.strong,.serif')];
    let guard = 0;
    while (body.scrollHeight > body.clientHeight + 0.5 && guard++ < 40) {
      for (const el of shrinkable) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size > 40) el.style.fontSize = (size * 0.95) + 'px';
      }
    }
    counters.forEach((c, i) => { c.textContent = keep[i]; });
    section.style.display = shown;
  }
};
window.__ready = document.fonts.ready.then(() => Promise.all(['400 40px Inter', '700 40px Inter', '800 40px Inter', '900 40px Inter', ...${JSON.stringify(Object.values(theme.fonts).map((f) => `${f.style} ${f.weight} 40px "${f.family}"`))}].map((f) => document.fonts.load(f)))).then(fit);
</script></body></html>`;
  return { html, duration, holdTimes: starts.map((s) => s + 4.0) };
}
