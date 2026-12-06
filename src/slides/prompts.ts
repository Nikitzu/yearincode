import type { Slide } from './types.js';

export const prompts: Slide = {
  id: 'prompts',
  dark: true,
  html: (d) => `
    <div class="serif l">You sent Claude</div>
    <div class="big accent" id="prompts-n" data-to="${d.prompts}">0</div>
    <div class="serif xl">prompts.</div>
    <div class="sub" id="prompts-sub">on ${d.activeDays} days, across ${d.sessions.toLocaleString('en-US')} sessions</div>`,
  browserSeekBody: `
    Y.count($('#prompts-n'), local, 0.5);
    Y.rise($('#prompts-sub'), local, 2.0, 20);`,
};
