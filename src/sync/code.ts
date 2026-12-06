import { createHash, randomInt, scryptSync } from 'node:crypto';

const WORDS = ['amber', 'apple', 'arrow', 'birch', 'blue', 'brave', 'cedar', 'clay', 'cloud', 'coral', 'crisp', 'dune', 'eagle', 'ember', 'fern', 'field', 'flint', 'frost', 'glade', 'grape', 'harbor', 'hazel', 'iris', 'ivory', 'jade', 'kite', 'lake', 'lemon', 'lilac', 'lunar', 'maple', 'meadow', 'mint', 'moss', 'north', 'oak', 'ocean', 'olive', 'orbit', 'pearl', 'pine', 'plum', 'quartz', 'quiet', 'raven', 'reef', 'river', 'robin', 'sage', 'sand', 'silver', 'slate', 'solar', 'spruce', 'stone', 'storm', 'sun', 'tide', 'tulip', 'velvet', 'violet', 'willow', 'wind', 'zephyr'];

export function newCode(): string {
  const w = () => WORDS[randomInt(WORDS.length)];
  return `${w()}-${w()}-${w()}-${String(randomInt(100)).padStart(2, '0')}`;
}

export function normalizeCode(code: string): string {
  return code.trim().toLowerCase().replace(/\s+/g, '-');
}

export function keyFor(code: string): Buffer {
  return scryptSync(normalizeCode(code), 'yearincode-lan-v1', 32);
}

export function beaconId(key: Buffer): string {
  return createHash('sha256').update(key).update('beacon').digest('hex').slice(0, 16);
}
