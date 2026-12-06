import type { Slide } from './types.js';
import { fmt } from './esc.js';
import { rankRows } from './rows.js';

export const tools: Slide = {
  id: 'tools',
  dark: true,
  html: (d) => {
    const top = Math.max(1, ...d.tools.map((t) => t.calls));
    return `
    <div class="serif m">Your top tools</div>
    ${rankRows(d.tools.map((t) => ({ name: t.name, value: fmt(t.calls), width: t.calls / top })))}
    <div class="sub" id="tools-total">${fmt(d.toolCalls)} tool calls in total</div>`;
  },
  browserSeekBody: `
    Y.rows(s, local);
    Y.rise($('#tools-total'), local, 2.2, 20);`,
};
