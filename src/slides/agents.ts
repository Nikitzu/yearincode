import type { Slide } from './types.js';
import { esc } from './esc.js';
import { rankRows } from './rows.js';

export const agents: Slide = {
  id: 'agents',
  dark: false,
  html: (d) => {
    const top = Math.max(1, ...d.agents.map((a) => a.share));
    const line = d.agents.length <= 1 ? `All in on ${esc(d.agents[0]?.name ?? 'one tool')}.` : `${d.agents.length} AI tools this year.`;
    return `
    <div class="serif m">Your AI tools</div>
    ${rankRows(d.agents.map((a) => ({ name: a.name, value: a.label, width: a.share / top })))}
    <div class="sub" id="agents-line">${line}</div>`;
  },
  browserSeekBody: `
    Y.rows(s, local);
    Y.rise($('#agents-line'), local, 2.2, 20);`,
};
