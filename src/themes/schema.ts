export const STYLES = ['flat', 'gradient', 'glow', 'grain'] as const;
export const SHAPES = ['none', 'circles', 'grid'] as const;
export const MOTIONS = ['calm', 'normal', 'lively'] as const;

export interface ThemeFile {
  name?: string;
  extends?: string;
  colors?: Partial<Record<ColorKey | 'accentAlt', string>>;
  fonts?: Partial<Record<FontKey, string>>;
  background?: { style?: (typeof STYLES)[number]; colors?: string[] };
  shapes?: (typeof SHAPES)[number];
  radius?: number;
  motion?: (typeof MOTIONS)[number];
  alternate?: boolean;
}

export const COLOR_KEYS = ['background', 'backgroundAlt', 'text', 'textAlt', 'accent', 'muted'] as const;
export const OPTIONAL_COLOR_KEYS = ['accentAlt'] as const;
export const FONT_KEYS = ['display', 'body', 'numbers'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];
export type FontKey = (typeof FONT_KEYS)[number];

export interface FontChoice {
  spec: string;
  family: string;
  weight: number;
  style: 'normal' | 'italic';
  file?: string;
}

export interface Theme {
  name: string;
  colors: Record<ColorKey | 'accentAlt', string>;
  fonts: Record<FontKey, FontChoice>;
  background: { style: (typeof STYLES)[number]; colors: string[] };
  shapes: (typeof SHAPES)[number];
  radius: number;
  motion: (typeof MOTIONS)[number];
  alternate: boolean;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const TOP = ['name', 'extends', 'colors', 'fonts', 'background', 'shapes', 'radius', 'motion', 'alternate'];

export function validateThemeFile(v: unknown, where: string): ThemeFile {
  const fail = (field: string, why: string): never => {
    throw new Error(`${where}: ${field} ${why}`);
  };
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail('theme', 'must be a JSON object');
  const t = v as Record<string, any>;
  for (const k of Object.keys(t)) if (!TOP.includes(k)) fail(k, 'is not a theme key');
  if (t.name !== undefined && (typeof t.name !== 'string' || !t.name.trim() || t.name.length > 40)) fail('name', 'must be a short text');
  if (t.extends !== undefined && typeof t.extends !== 'string') fail('extends', 'must be a theme name or path');
  if (t.colors !== undefined) {
    if (typeof t.colors !== 'object' || Array.isArray(t.colors)) fail('colors', 'must be an object');
    for (const [k, c] of Object.entries(t.colors)) {
      if (![...COLOR_KEYS, ...OPTIONAL_COLOR_KEYS].includes(k as never)) fail(`colors.${k}`, `is not a color key (use ${[...COLOR_KEYS, ...OPTIONAL_COLOR_KEYS].join(', ')})`);
      if (typeof c !== 'string' || !HEX.test(c)) fail(`colors.${k}`, 'must be a hex color like #1F1A17');
    }
  }
  if (t.fonts !== undefined) {
    if (typeof t.fonts !== 'object' || Array.isArray(t.fonts)) fail('fonts', 'must be an object');
    for (const [k, f] of Object.entries(t.fonts)) {
      if (!(FONT_KEYS as readonly string[]).includes(k)) fail(`fonts.${k}`, `is not a font key (use ${FONT_KEYS.join(', ')})`);
      if (typeof f !== 'string' || !f.trim()) fail(`fonts.${k}`, 'must be a font name or a .woff2 file');
    }
  }
  if (t.background !== undefined) {
    if (typeof t.background !== 'object' || Array.isArray(t.background)) fail('background', 'must be an object');
    for (const k of Object.keys(t.background)) if (k !== 'style' && k !== 'colors') fail(`background.${k}`, 'is not a background key');
    if (t.background.style !== undefined && !STYLES.includes(t.background.style)) fail('background.style', `must be one of ${STYLES.join(', ')}`);
    if (t.background.colors !== undefined && (!Array.isArray(t.background.colors) || t.background.colors.length > 3 || !t.background.colors.every((c: unknown) => typeof c === 'string' && HEX.test(c)))) fail('background.colors', 'must be up to 3 hex colors');
  }
  if (t.shapes !== undefined && !SHAPES.includes(t.shapes)) fail('shapes', `must be one of ${SHAPES.join(', ')}`);
  if (t.radius !== undefined && (typeof t.radius !== 'number' || t.radius < 0 || t.radius > 40)) fail('radius', 'must be a number from 0 to 40');
  if (t.motion !== undefined && !MOTIONS.includes(t.motion)) fail('motion', `must be one of ${MOTIONS.join(', ')}`);
  if (t.alternate !== undefined && typeof t.alternate !== 'boolean') fail('alternate', 'must be true or false');
  return t as ThemeFile;
}
