import type { Theme } from '../themes/schema.js';
import { HEIGHT, WIDTH } from './layout.js';

const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function backgroundCss(theme: Theme, base: string): string {
  const [a = theme.colors.accent, b = a, c = b] = theme.background.colors;
  switch (theme.background.style) {
    case 'gradient':
      return `background:linear-gradient(165deg, ${base} 35%, color-mix(in srgb, ${a} 35%, ${base}) 100%)`;
    case 'glow':
      return `background:radial-gradient(circle at 18% 12%, color-mix(in srgb, ${a} 55%, transparent) 0, transparent 42%),radial-gradient(circle at 88% 42%, color-mix(in srgb, ${b} 50%, transparent) 0, transparent 46%),radial-gradient(circle at 35% 96%, color-mix(in srgb, ${c} 45%, transparent) 0, transparent 44%),${base}`;
    case 'grain':
      return `background:${GRAIN},${base}`;
    default:
      return `background:${base}`;
  }
}

export function shapesHtml(theme: Theme, index: number): string {
  if (theme.shapes === 'circles') {
    const [a = theme.colors.accent, b = theme.colors.backgroundAlt] = theme.background.colors;
    const flip = index % 2 === 1;
    return `<div class="decor" style="position:absolute;width:620px;height:620px;border-radius:50%;background:${flip ? b : a};${flip ? 'left:-260px;top:-200px' : 'right:-240px;top:-220px'}"></div>
<div class="decor" style="position:absolute;width:300px;height:300px;background:${flip ? a : b};transform:rotate(${18 + index * 7}deg);${flip ? 'right:-90px' : 'left:-110px'};bottom:-80px"></div>`;
  }
  if (theme.shapes === 'grid') {
    return `<div class="decor" style="position:absolute;inset:0;background-image:linear-gradient(to right, color-mix(in srgb, var(--fg) 10%, transparent) 2px, transparent 2px),linear-gradient(to bottom, color-mix(in srgb, var(--fg) 10%, transparent) 2px, transparent 2px);background-size:${WIDTH / 6}px ${HEIGHT / 12}px"></div>`;
  }
  return '';
}
