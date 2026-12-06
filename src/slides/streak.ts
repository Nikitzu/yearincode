import type { Slide } from './types.js';
import { fmt } from './esc.js';

export const streak: Slide = {
  id: 'streak',
  dark: false,
  html: (d) => {
    const dots = Array.from({ length: Math.min(d.streak.days, 30) }, () => '<div class="dot"></div>').join('');
    return `
    <div class="serif m">Your longest streak</div>
    <div class="big accent" style="font-size:150px"><span id="streak-n" data-to="${d.streak.days}">0</span> days</div>
    <div class="dots" id="streak-dots">${dots}</div>
    <div class="sub tight" id="streak-sub">${d.streak.from} to ${d.streak.to}, every single day</div>
    <div class="divider" id="streak-best">
      <div class="serif s">Your biggest day</div>
      <div class="mid">${fmt(d.bestDay.prompts)} prompts</div>
      <div class="sub tight">on ${d.bestDay.date}</div>
    </div>`;
  },
  browserSeekBody: `
    Y.count($('#streak-n'), local, 0.4);
    s.querySelectorAll('#streak-dots .dot').forEach((dot, i) => { dot.style.opacity = String(0.15 + 0.85 * Y.clamp((local - 0.5 - i * 0.05) / 0.15)); });
    Y.rise($('#streak-sub'), local, 1.7, 20);
    Y.rise($('#streak-best'), local, 2.3, 30);`,
};
