import type { Slide } from './types.js';

const BOOKS = [120, 150, 104, 136, 146, 112, 128, 150, 98, 140, 124, 146, 110, 134];

export const tokens: Slide = {
  id: 'tokens',
  dark: true,
  html: (d) => `
    <div class="serif m">Tokens through Claude</div>
    <div class="huge accent" id="tokens-big" style="font-size:200px;transform-origin:0 50%">${d.tokensLabel}</div>
    <div class="sub tight" id="tokens-cache">${d.cacheShare}% of it read straight from cache</div>
    <div class="books" id="tokens-books">${BOOKS.map((h, i) => `<div class="book${i % 3 === 1 ? ' hot' : ''}" style="height:${h}px;opacity:${0.3 + (i % 4) * 0.15}"></div>`).join('')}</div>
    <div class="note" id="tokens-novels">Claude wrote about <b class="accent"><span id="tokens-n" data-to="${d.novels}">0</span> novels</b> of words for you.</div>`,
  browserSeekBody: `
    const k = Y.clamp((local - 0.4) / 0.7);
    $('#tokens-big').style.opacity = String(k);
    $('#tokens-big').style.transform = 'scale(' + (0.6 + 0.4 * Y.back(k)) + ')';
    Y.rise($('#tokens-cache'), local, 1.1, 20);
    s.querySelectorAll('#tokens-books .book').forEach((b, i) => { b.style.transform = 'scaleY(' + Y.back(Y.clamp((local - 1.5 - i * 0.05) / 0.35)) + ')'; });
    Y.count($('#tokens-n'), local, 1.6);
    Y.rise($('#tokens-novels'), local, 1.6, 20);`,
};
