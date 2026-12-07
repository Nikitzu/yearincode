import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import type { Reader } from '../events.js';
import { claudeCode } from './claude-code.js';
import { pi } from './pi.js';
import { cowork } from './cowork.js';
import { codex } from './codex.js';
import { opencode } from './opencode.js';
import { cursor } from './cursor.js';
import { geminiCli } from './gemini-cli.js';

export const READERS: Reader[] = [claudeCode, pi, cowork, codex, opencode, cursor, geminiCli];

export function parseOverrides(values: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const v of values) {
    const i = v.indexOf('=');
    const name = v.slice(0, i);
    if (i < 1 || !READERS.some((r) => r.name === name)) {
      throw new Error(`--path expects <source>=<folder>, with source one of: ${READERS.map((r) => r.name).join(', ')}`);
    }
    out[name] = v.slice(i + 1);
  }
  return out;
}

export function resolveDir(reader: Reader, overrides: Record<string, string>, env = process.env, platform = process.platform, home = homedir()): string | undefined {
  if (overrides[reader.name]) return overrides[reader.name];
  return reader.defaultPaths(platform, env, home).find((p) => existsSync(p));
}
