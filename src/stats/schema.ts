import type { Source } from '../events.js';

export const SCHEMA = 2;
export const READABLE_SCHEMAS = [1, 2];
export const SOURCES: Source[] = ['claude-code', 'claude-code-sdk', 'pi', 'claude-app', 'cowork', 'codex', 'opencode', 'cursor', 'gemini-cli'];

export interface SessionStats {
  id: string;
  source: Source;
  project: string;
  days: Record<string, [prompts: number, replies: number]>;
  hours: Record<string, number>;
  models: Record<string, number>;
  providers?: Record<string, string>;
  tools: Record<string, number>;
  tokens: [input: number, output: number, cacheRead: number, cacheWrite: number];
  lines: [added: number, removed: number];
  prs: string[];
  first: string;
  night?: string;
}

export interface MachineStats {
  schema: 1 | 2;
  tool: 'yearincode';
  machine: string;
  year: number;
  generatedAt: string;
  sessions: SessionStats[];
}

class StatsError extends Error {}

const isCount = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isCounts = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every(isCount);
const isCountMap = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(isCount);
const MINUTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function validateStats(value: unknown, file: string): MachineStats {
  const fail = (field: string, why: string): never => {
    throw new StatsError(`${file}: ${field} ${why}`);
  };
  if (!value || typeof value !== 'object') fail('file', 'is not a JSON object');
  const v = value as Record<string, any>;
  if (!READABLE_SCHEMAS.includes(v.schema)) fail('schema', `is ${JSON.stringify(v.schema)}, this version of yearincode reads schema ${READABLE_SCHEMAS.join(' and ')}; update yearincode`);
  if (v.tool !== 'yearincode') fail('tool', 'is missing or not "yearincode"');
  if (typeof v.machine !== 'string' || !/^[\w.-]{1,40}$/.test(v.machine)) fail('machine', 'is missing or invalid');
  if (!Number.isInteger(v.year)) fail('year', 'is missing or invalid');
  if (typeof v.generatedAt !== 'string') fail('generatedAt', 'is missing');
  if (!Array.isArray(v.sessions)) fail('sessions', 'is missing');
  v.sessions.forEach((s: any, i: number) => {
    const at = (f: string) => `sessions[${i}].${f}`;
    if (typeof s?.id !== 'string' || !/^[0-9a-f]{64}$/.test(s.id)) fail(at('id'), 'is not a hash');
    if (!SOURCES.includes(s.source)) fail(at('source'), 'is unknown');
    if (typeof s.project !== 'string' || !/^[0-9a-f]{12}$/.test(s.project)) fail(at('project'), 'is not a hash');
    if (!s.days || typeof s.days !== 'object' || !Object.entries(s.days).every(([d, c]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && isCounts(c, 2))) fail(at('days'), 'is invalid');
    if (!isCountMap(s.hours) || !Object.keys(s.hours).every((h) => /^(1?\d|2[0-3])$/.test(h))) fail(at('hours'), 'is invalid');
    if (!isCountMap(s.models)) fail(at('models'), 'is invalid');
    if (s.providers !== undefined && (!s.providers || typeof s.providers !== 'object' || Array.isArray(s.providers) || !Object.values(s.providers).every((p) => typeof p === 'string' && /^[\w.-]{1,40}$/.test(p as string)))) fail(at('providers'), 'is invalid');
    if (!isCountMap(s.tools)) fail(at('tools'), 'is invalid');
    if (!isCounts(s.tokens, 4)) fail(at('tokens'), 'is invalid');
    if (!isCounts(s.lines, 2)) fail(at('lines'), 'is invalid');
    if (!Array.isArray(s.prs) || !s.prs.every((p: unknown) => typeof p === 'string' && /^[0-9a-f]{12}$/.test(p))) fail(at('prs'), 'is invalid');
    if (typeof s.first !== 'string' || !MINUTE.test(s.first)) fail(at('first'), 'is invalid');
    if (s.night !== undefined && (typeof s.night !== 'string' || !MINUTE.test(s.night))) fail(at('night'), 'is invalid');
  });
  return v as MachineStats;
}
