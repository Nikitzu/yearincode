import type { Slide } from './types.js';
import { esc } from './esc.js';
import { rankRows } from './rows.js';

export const models: Slide = {
  id: 'models',
  dark: false,
  html: (d) => {
    const top = Math.max(1, ...d.models.map((m) => m.share));
    return `
    <div class="serif m">Your models</div>
    ${rankRows(d.models.map((m) => ({ name: m.name, value: m.share + '%', width: m.share / top })))}
    <div class="sub" id="models-line">${esc(d.modelsLine)}</div>`;
  },
  browserSeekBody: `
    Y.rows(s, local);
    Y.rise($('#models-line'), local, 2.2, 20);`,
};
