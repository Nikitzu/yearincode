import type { Source } from '../events.js';
import type { MachineStats, SessionStats } from './schema.js';
import { providerOf } from './aggregate.js';

export interface Summary {
  year: number;
  machines: number;
  sessions: number;
  prompts: number;
  replies: number;
  activeDays: number;
  days: Record<string, [number, number]>;
  hours: number[];
  models: Record<string, number>;
  providers: Record<string, string>;
  tools: Record<string, number>;
  tokens: [number, number, number, number];
  lines: [number, number];
  prs: number;
  sources: Partial<Record<Source, { prompts: number; sessions: number }>>;
  projects: { count: number; topShare: number };
  first?: string;
  night?: string;
}

const add = (m: Record<string, number>, from: Record<string, number>) => {
  for (const [k, v] of Object.entries(from)) m[k] = (m[k] ?? 0) + v;
};

export function uniqueSessions(files: MachineStats[]): SessionStats[] {
  const byId = new Map<string, SessionStats>();
  for (const f of files) for (const s of f.sessions) if (!byId.has(s.id)) byId.set(s.id, s);
  return [...byId.values()];
}

export function summarize(files: MachineStats[]): Summary {
  const sessions = uniqueSessions(files);
  const out: Summary = {
    year: files[0]?.year ?? new Date().getFullYear(),
    machines: new Set(files.map((f) => f.machine)).size,
    sessions: sessions.length, prompts: 0, replies: 0, activeDays: 0, days: {}, hours: Array(24).fill(0),
    models: {}, providers: {}, tools: {}, tokens: [0, 0, 0, 0], lines: [0, 0], prs: 0, sources: {}, projects: { count: 0, topShare: 0 },
  };
  const prs = new Set<string>();
  const perProject: Record<string, number> = {};
  for (const s of sessions) {
    let sessionPrompts = 0;
    for (const [day, [p, r]] of Object.entries(s.days)) {
      const d = (out.days[day] ??= [0, 0]);
      d[0] += p;
      d[1] += r;
      sessionPrompts += p;
    }
    for (const [h, n] of Object.entries(s.hours)) out.hours[Number(h)] += n;
    add(out.models, s.models);
    for (const m of Object.keys(s.models)) out.providers[m] ??= s.providers?.[m] ?? providerOf(m);
    add(out.tools, s.tools);
    s.tokens.forEach((v, i) => (out.tokens[i] += v));
    out.lines[0] += s.lines[0];
    out.lines[1] += s.lines[1];
    s.prs.forEach((p) => prs.add(p));
    const src = (out.sources[s.source] ??= { prompts: 0, sessions: 0 });
    src.prompts += sessionPrompts;
    src.sessions++;
    perProject[s.project] = (perProject[s.project] ?? 0) + sessionPrompts;
    if (!out.first || s.first < out.first) out.first = s.first;
    if (s.night && (!out.night || s.night.slice(11) > out.night.slice(11))) out.night = s.night;
  }
  for (const [p, r] of Object.values(out.days)) {
    out.prompts += p;
    out.replies += r;
  }
  out.activeDays = Object.values(out.days).filter(([p]) => p > 0).length;
  out.prs = prs.size;
  const counts = Object.values(perProject);
  out.projects = { count: counts.length, topShare: out.prompts ? Math.max(0, ...counts) / out.prompts : 0 };
  return out;
}
