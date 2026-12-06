import type { Slide } from './types.js';

export const intro: Slide = {
  id: 'intro',
  dark: false,
  html: (d) => `
    <div class="serif l" id="intro-l1">Your year with</div>
    <div class="title" id="intro-l2">Claude Code</div>
    <div class="huge accent" id="intro-year">${d.year}</div>`,
  browserSeekBody: `
    const k = Y.ease(Y.clamp(local / 1.2));
    $('#intro-l1').style.transform = 'translateY(' + (30 * (1 - Y.ease(Y.clamp(local / 0.8)))) + 'px)';
    $('#intro-l2').style.transform = 'translateY(' + (40 * (1 - Y.ease(Y.clamp(local / 0.8)))) + 'px)';
    $('#intro-year').style.transform = 'translateY(' + (120 * (1 - k)) + 'px) scale(' + (0.9 + 0.1 * k) + ')';
    $('#intro-body').style.transform = 'translateY(' + (-24 * Y.clamp((local - 1) / 3.4)) + 'px)';`,
};
