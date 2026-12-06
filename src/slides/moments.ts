import type { Slide } from './types.js';
import { esc } from './esc.js';

export const moments: Slide = {
  id: 'moments',
  dark: false,
  html: (d) => `
    <div class="serif m">Moments</div>
    ${d.moments.map((m) => `<div class="card"><div class="label">${esc(m.label)}</div><div class="card-value accent">${esc(m.value)}</div>${m.detail ? `<div class="sub tight">${esc(m.detail)}</div>` : ''}</div>`).join('')}`,
  browserSeekBody: `
    s.querySelectorAll('.card').forEach((c, i) => Y.rise(c, local, 0.4 + i * 0.4, 50));`,
};
