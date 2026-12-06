import type { Slide } from './types.js';
import { esc } from './esc.js';

export const hours: Slide = {
  id: 'hours',
  dark: true,
  html: (d) => {
    const max = Math.max(1, ...d.hours);
    const bars = d.hours.map((v, i) => `<div class="bar${i === d.peakHour ? ' peak' : ''}" style="height:${Math.max(3, (v / max) * 220)}px"></div>`).join('');
    return `
    <div class="serif l">You peak at</div>
    <div class="big accent" id="hours-big" style="transform-origin:0 50%">${d.peakHourLabel}</div>
    <div class="chart" id="hours-chart" style="height:220px;gap:5px;margin-top:36px">${bars}</div>
    <div class="axis spread"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>12a</span></div>
    <div class="strong" id="hours-dp">${esc(d.daypart.name)}.</div>
    <div class="sub tight" id="hours-line">${esc(d.daypart.line)} ${d.weekdayShare}% on weekdays.</div>`;
  },
  browserSeekBody: `
    const k = Y.clamp((local - 0.4) / 0.6);
    $('#hours-big').style.opacity = String(k);
    $('#hours-big').style.transform = 'scale(' + (0.85 + 0.15 * Y.back(k)) + ')';
    s.querySelectorAll('#hours-chart .bar').forEach((b, i) => { b.style.transform = 'scaleY(' + Y.ease(Y.clamp((local - 0.7 - i * 0.03) / 0.4)) + ')'; });
    const peak = s.querySelector('#hours-chart .peak');
    if (peak) peak.style.opacity = String(0.35 + 0.65 * Y.clamp((local - 1.7) / 0.4));
    Y.rise($('#hours-dp'), local, 2.0, 20);
    Y.rise($('#hours-line'), local, 2.3, 20);`,
};
