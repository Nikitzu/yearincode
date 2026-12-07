import type { Slide } from './types.js';
import { esc } from './esc.js';

const wordsLabel = (w: number) => (w >= 1e6 ? `${(w / 1e6).toFixed(1).replace(/\.0$/, '')} million` : w >= 1e3 ? `${Math.round(w / 1e3)} thousand` : String(w));

const BOOKS = [120, 150, 104, 136, 146, 112, 128, 150, 98, 140, 124, 146, 110, 134];

export const tokens: Slide = {
  id: 'tokens',
  dark: true,
  html: (d) => `
    <div class="serif m">Tokens through Claude</div>
    <div class="huge accent" id="tokens-big" style="font-size:200px;transform-origin:0 50%">${d.tokensLabel}</div>
    <div class="sub tight" id="tokens-cache">${d.cacheShare}% of it read straight from cache</div>
    <div class="books" id="tokens-books">${BOOKS.map((h, i) => `<div class="book${i % 3 === 1 ? ' hot' : ''}" style="height:${h}px;opacity:${0.3 + (i % 4) * 0.15}"></div>`).join('')}</div>
    <div class="note" id="tokens-words">Claude wrote about <b class="accent">${wordsLabel(d.words)} words</b> for you. That's ${d.book.times !== undefined ? `<b class="accent">${d.book.times.toLocaleString('en-US')}×</b>` : `<b class="accent">${d.book.percent}%</b> of`} ${esc(d.book.title)}.</div>`,
  browserSeekBody: `
    const k = Y.clamp((local - 0.4) / 0.7);
    $('#tokens-big').style.opacity = String(k);
    $('#tokens-big').style.transform = 'scale(' + (0.6 + 0.4 * Y.back(k)) + ')';
    Y.rise($('#tokens-cache'), local, 1.1, 20);
    s.querySelectorAll('#tokens-books .book').forEach((b, i) => { b.style.transform = 'scaleY(' + Y.back(Y.clamp((local - 1.5 - i * 0.05) / 0.35)) + ')'; });
    Y.rise($('#tokens-words'), local, 1.6, 20);`,
};
