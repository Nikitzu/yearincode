import type { Slide } from './types.js';
import { esc, fmt } from './esc.js';

export const summary: Slide = {
  id: 'summary',
  dark: true,
  html: (d) => {
    const cells = [[fmt(d.prompts), 'prompts'], [fmt(d.linesAdded), 'lines of code'], [fmt(d.prs), 'pull requests'], [d.streak.days + ' days', 'best streak']];
    return `
    <div class="serif m">You are</div>
    <div class="title accent" id="summary-persona" style="transform-origin:0 50%">${esc(d.persona.name)}</div>
    <div class="sub tight" id="summary-line">${esc(d.persona.line)}</div>
    ${d.projectsLine ? `<div class="sub tight" id="summary-proj">${esc(d.projectsLine)}</div>` : ''}
    ${d.sourcesLine ? `<div class="sub tight" id="summary-src">${esc(d.sourcesLine)}</div>` : ''}
    <div class="grid" id="summary-grid">${cells.map(([v, l]) => `<div class="cell"><div class="cell-v">${v}</div><div class="label">${l}</div></div>`).join('')}</div>`;
  },
  browserSeekBody: `
    const k = Y.clamp((local - 0.4) / 0.7);
    $('#summary-persona').style.opacity = String(k);
    $('#summary-persona').style.transform = 'scale(' + (0.8 + 0.2 * Y.back(k)) + ')';
    ['#summary-line', '#summary-proj', '#summary-src'].forEach((id, i) => { const el = $(id); if (el) Y.rise(el, local, 1.0 + i * 0.3, 20); });
    s.querySelectorAll('.cell').forEach((c, i) => Y.rise(c, local, 1.9 + i * 0.15, 30));`,
};
