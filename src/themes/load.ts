import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { packageRoot } from '../pkgroot.js';
import { COLOR_KEYS, FONT_KEYS, validateThemeFile, type FontChoice, type Theme, type ThemeFile } from './schema.js';

export const BUNDLED_FAMILIES = ['Inter', 'EB Garamond', 'JetBrains Mono'];
const WEIGHTS: Record<string, number> = { Regular: 400, Medium: 500, Bold: 700, ExtraBold: 800, Black: 900 };
const BUNDLED: Record<string, string[]> = {
  Inter: ['400-normal', '700-normal', '800-normal', '900-normal'],
  'EB Garamond': ['400-normal', '400-italic', '500-normal', '500-italic'],
  'JetBrains Mono': ['400-normal', '700-normal', '800-normal'],
};
const label = (key: string) => {
  const [w, s] = key.split('-');
  const name = Object.entries(WEIGHTS).find(([, n]) => String(n) === w)![0];
  return s === 'italic' ? `${name} Italic` : name;
};

export function builtinThemes(): string[] {
  return ['editorial', 'duotone', 'glass', 'phosphor', 'paper'].filter((n) => existsSync(join(packageRoot(), 'themes', `${n}.json`)));
}

function locate(spec: string, from?: string): string {
  if (/^[a-z]+$/.test(spec)) {
    const p = join(packageRoot(), 'themes', `${spec}.json`);
    if (existsSync(p)) return p;
    throw new Error(`no built-in theme "${spec}" (built-in: ${builtinThemes().join(', ')})`);
  }
  const p = isAbsolute(spec) ? spec : resolve(from ?? process.cwd(), spec);
  if (!existsSync(p)) throw new Error(`theme file not found: ${p}`);
  return p;
}

function parseFont(value: string, field: string, base: string): FontChoice {
  if (value.endsWith('.woff2')) {
    const file = resolve(base, value);
    if (!existsSync(file)) throw new Error(`${field}: font file ${value} not found next to the theme`);
    return { spec: value, family: 'custom-' + field.replace(/\W/g, '-'), weight: 400, style: 'normal', file };
  }
  let rest = value.trim();
  let style: FontChoice['style'] = 'normal';
  if (/ Italic$/.test(rest)) {
    style = 'italic';
    rest = rest.replace(/ Italic$/, '');
  }
  let weight = 400;
  const w = rest.match(/ (Regular|Medium|Bold|ExtraBold|Black)$/);
  if (w) {
    weight = WEIGHTS[w[1]];
    rest = rest.slice(0, -w[0].length);
  }
  if (!BUNDLED_FAMILIES.includes(rest)) throw new Error(`${field}: "${value}" is not a bundled font (${BUNDLED_FAMILIES.join(', ')}); give a .woff2 file instead`);
  if (!BUNDLED[rest].includes(`${weight}-${style}`)) throw new Error(`${field}: "${value}" is not bundled; ${rest} comes as ${BUNDLED[rest].map(label).join(', ')}`);
  return { spec: value, family: rest, weight, style };
}

function merge(base: ThemeFile, over: ThemeFile): ThemeFile {
  return {
    ...base,
    ...over,
    colors: { ...base.colors, ...over.colors },
    fonts: { ...base.fonts, ...over.fonts },
    background: { ...base.background, ...over.background },
  };
}

interface Raw { file: ThemeFile; fontBase: Record<string, string> }

function readRaw(spec: string, from: string | undefined, depth: number): Raw {
  if (depth > 5) throw new Error('themes extend each other too deeply');
  const path = locate(spec, from);
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`${path}: not valid JSON (${(err as Error).message})`);
  }
  const file = validateThemeFile(json, path);
  const own: Record<string, string> = Object.fromEntries(Object.keys(file.fonts ?? {}).map((k) => [k, dirname(path)]));
  if (!file.extends) return { file, fontBase: own };
  const parent = readRaw(file.extends, dirname(path), depth + 1);
  return { file: { ...merge(parent.file, file), extends: undefined }, fontBase: { ...parent.fontBase, ...own } };
}

const luminance = (hex: string) => {
  const h = hex.length === 4 ? hex.slice(1).split('').map((c) => c + c).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export async function loadTheme(spec: string): Promise<Theme> {
  const { file, fontBase } = readRaw(spec, undefined, 0);
  const where = locate(spec);
  for (const k of COLOR_KEYS) if (!file.colors?.[k]) throw new Error(`${where}: colors.${k} is missing (or add "extends": "editorial")`);
  for (const k of FONT_KEYS) if (!file.fonts?.[k]) throw new Error(`${where}: fonts.${k} is missing`);
  const colors = { ...file.colors, accentAlt: file.colors?.accentAlt ?? file.colors!.accent! } as Theme['colors'];
  const pairs: [string, string, number][] = [['text', 'background', 4.5], ['accent', 'background', 3], ['muted', 'background', 3]];
  if (file.alternate ?? true) pairs.push(['textAlt', 'backgroundAlt', 4.5], ['accentAlt', 'backgroundAlt', 3]);
  for (const [fg, bg, min] of pairs) {
    const c = contrast(colors[fg as keyof typeof colors], colors[bg as keyof typeof colors]);
    if (c < min) throw new Error(`${where}: colors.${fg} on colors.${bg} has contrast ${c.toFixed(2)}, needs at least ${min} to stay readable`);
  }
  const fonts = Object.fromEntries(FONT_KEYS.map((k) => [k, parseFont(file.fonts![k]!, `fonts.${k}`, fontBase[k] ?? dirname(where))])) as Theme['fonts'];
  return {
    name: file.name ?? 'Custom',
    colors,
    fonts,
    background: { style: file.background?.style ?? 'flat', colors: file.background?.colors ?? [] },
    shapes: file.shapes ?? 'none',
    radius: file.radius ?? 4,
    motion: file.motion ?? 'normal',
    alternate: file.alternate ?? true,
  };
}
