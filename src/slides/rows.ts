import { esc } from './esc.js';

export function rankRows(rows: { name: string; value: string; width: number }[]): string {
  return rows
    .map((r, i) => `<div class="row">
      <div class="row-top"><span class="rank">0${i + 1}</span><span class="row-name">${esc(r.name)}</span><span class="row-val">${esc(r.value)}</span></div>
      <div class="track"><div class="fill" style="width:${Math.max(1.5, r.width * 100)}%"></div></div>
    </div>`)
    .join('');
}
