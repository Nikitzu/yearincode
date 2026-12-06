import type { Slide } from './types.js';
import { fmt } from './esc.js';

export const months: Slide = {
  id: 'months',
  dark: false,
  html: (d) => {
    const max = Math.max(1, ...d.months);
    const bars = d.months.map((v, i) => `<div class="bar${i === d.peakMonth.index ? ' peak' : ''}" style="height:${Math.max(4, (v / max) * 440)}px"></div>`).join('');
    const labels = 'JFMAMJJASOND'.split('').map((l) => `<div>${l}</div>`).join('');
    return `
    <div class="serif m">Your year, month by month</div>
    <div class="chart" id="months-chart" style="height:440px;gap:10px">${bars}</div>
    <div class="axis" style="gap:10px">${labels}</div>
    <div class="note" id="months-note"><b class="accent">${d.peakMonth.name}</b> was your busiest: ${fmt(d.peakMonth.prompts)} prompts.</div>`;
  },
  browserSeekBody: `
    const bars = s.querySelectorAll('#months-chart .bar');
    bars.forEach((b, i) => { b.style.transform = 'scaleY(' + Y.ease(Y.clamp((local - 0.5 - i * 0.08) / 0.5)) + ')'; });
    const peak = s.querySelector('#months-chart .peak');
    if (peak) peak.style.opacity = String(0.35 + 0.65 * Y.clamp((local - 1.9) / 0.4));
    Y.rise($('#months-note'), local, 2.2, 20);`,
};
