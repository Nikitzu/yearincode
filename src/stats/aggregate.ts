import type { Event } from '../events.js';
import type { MachineStats, SessionStats } from './schema.js';

export interface AggregateOptions {
  year: number;
  machine: string;
  timeZone?: string;
  now?: Date;
}

function localParts(at: Date, timeZone: string | undefined) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), minute: `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`, year: Number(parts.year) };
}

export function providerOf(model: string): string {
  if (/^claude|opus|sonnet|haiku|fable/i.test(model)) return 'anthropic';
  if (/^(gpt|o\d|codex)/i.test(model)) return 'openai';
  if (/^gemini/i.test(model)) return 'google';
  return 'other';
}

const bump = (m: Record<string, number>, k: string, n = 1) => {
  m[k] = (m[k] ?? 0) + n;
};

export function aggregate(events: Iterable<Event>, opts: AggregateOptions): MachineStats {
  const sessions = new Map<string, SessionStats>();
  for (const e of events) {
    const t = localParts(e.at, opts.timeZone);
    if (t.year !== opts.year) continue;
    let s = sessions.get(e.session);
    if (!s) {
      s = { id: e.session, source: e.source, project: e.project ?? '000000000000', days: {}, hours: {}, models: {}, tools: {}, tokens: [0, 0, 0, 0], lines: [0, 0], prs: [], first: '' };
      sessions.set(e.session, s);
    }
    if (e.project && s.project === '000000000000') s.project = e.project;
    const day = (s.days[t.day] ??= [0, 0]);
    if (e.kind === 'prompt') {
      day[0]++;
      bump(s.hours, String(t.hour));
      if (!s.first || t.minute < s.first) s.first = t.minute;
      if (t.hour < 5) {
        const clock = t.minute.slice(11);
        if (!s.night || clock > s.night.slice(11)) s.night = t.minute;
      }
    } else if (e.kind === 'reply') {
      day[1]++;
    } else if (e.kind === 'pr' && e.pr && !s.prs.includes(e.pr)) {
      s.prs.push(e.pr);
    }
    if (e.tokens) {
      s.tokens[0] += e.tokens.input;
      s.tokens[1] += e.tokens.output;
      s.tokens[2] += e.tokens.cacheRead;
      s.tokens[3] += e.tokens.cacheWrite;
      if (e.model) bump(s.models, e.model, e.tokens.input + e.tokens.output);
    }
    if (e.model) {
      s.models[e.model] ??= 0;
      (s.providers ??= {})[e.model] = (e.provider ?? providerOf(e.model)).toLowerCase();
    }
    for (const tool of e.tools ?? []) bump(s.tools, tool);
    if (e.lines) {
      s.lines[0] += e.lines.added;
      s.lines[1] += e.lines.removed;
    }
  }
  const kept = [...sessions.values()].filter((s) => s.first);
  for (const s of kept) for (const [d, c] of Object.entries(s.days)) if (c[0] === 0 && c[1] === 0) delete s.days[d];
  return { schema: 2, tool: 'yearincode', machine: opts.machine, year: opts.year, generatedAt: (opts.now ?? new Date()).toISOString(), sessions: kept };
}
