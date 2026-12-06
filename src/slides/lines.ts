import type { Slide } from './types.js';
import { fmt } from './esc.js';

export const lines: Slide = {
  id: 'lines',
  dark: true,
  html: (d) => `
    <div class="serif l">And Claude wrote you</div>
    <div class="big accent" id="lines-n" data-to="${d.linesAdded}">0</div>
    <div class="serif xl">lines of code.</div>
    <div class="sub" id="lines-sub">and removed ${fmt(d.linesRemoved)} along the way</div>`,
  browserSeekBody: `
    Y.count($('#lines-n'), local, 0.5);
    Y.rise($('#lines-sub'), local, 2.0, 20);`,
};
