import type { Source } from './events.js';
import type { Summary } from './stats/summarize.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SOURCE_LABEL: Record<Source, string> = { 'claude-code': 'Claude Code', 'claude-code-sdk': 'Claude Code (other apps)', pi: 'pi', 'claude-app': 'Claude app', cowork: 'Cowork', codex: 'Codex', opencode: 'OpenCode', cursor: 'Cursor', 'gemini-cli': 'Gemini CLI' };

export interface SlideData {
  year: number;
  machines: number;
  prompts: number;
  activeDays: number;
  sessions: number;
  months: number[];
  peakMonth: { name: string; prompts: number; index: number };
  linesAdded: number;
  linesRemoved: number;
  hours: number[];
  peakHour: number;
  peakHourLabel: string;
  daypart: { name: string; line: string };
  weekdayShare: number;
  topWeekday: string;
  streak: { days: number; from: string; to: string };
  bestDay: { date: string; prompts: number };
  models: { name: string; share: number }[];
  modelsLine: string;
  tokensLabel: string;
  cacheShare: number;
  words: number;
  book: Book;
  tools: { name: string; calls: number }[];
  toolCalls: number;
  moments: { label: string; value: string; detail: string }[];
  persona: { name: string; line: string };
  projectsLine?: string;
  prs: number;
  sourcesLine?: string;
  agents: { name: string; share: number; label: string }[];
}

const short = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}`;
};
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const pct = (x: number) => Math.round(x * 100);
const dayIndex = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;
const weekday = (iso: string) => new Date(dayIndex(iso) * 86400000).getUTCDay();

export function prettyModel(id: string): string {
  const gpt = id.match(/^gpt-([\d.]+)(?:-(.+))?$/i);
  if (gpt) return `GPT-${gpt[1]}${gpt[2] ? ' ' + gpt[2].split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : ''}`;
  const gem = id.match(/^gemini-([\d.]+)-(.+)$/i);
  if (gem) return `Gemini ${gem[1]} ${gem[2].split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')}`;
  const dotted = id.match(/^claude-(\d+(?:\.\d+)?)-(opus|sonnet|haiku|fable)/i);
  if (dotted) return `${dotted[2][0].toUpperCase()}${dotted[2].slice(1).toLowerCase()} ${dotted[1]}`;
  const m = id.match(/^claude-(?:(\d+)-(\d+)-)?(opus|sonnet|haiku|fable)(?:-(\d+)(?:-(\d{1,2}))?)?(?:-\d{8})?$/);
  if (!m) return id;
  const family = m[3][0].toUpperCase() + m[3].slice(1);
  const version = m[1] ? `${m[1]}.${m[2]}` : m[5] ? `${m[4]}.${m[5]}` : (m[4] ?? '');
  return version ? `${family} ${version}` : family;
}

const activeDays = (days: Summary['days']) => Object.entries(days).filter(([, [p]]) => p > 0).map(([d]) => d).sort();

export function longestStreak(days: Summary['days']): { days: number; from: string; to: string } {
  const list = activeDays(days);
  let best = { days: 0, from: '', to: '' };
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if (i > 0 && dayIndex(list[i]) - dayIndex(list[i - 1]) !== 1) start = i;
    const len = i - start + 1;
    if (len > best.days) best = { days: len, from: short(list[start]), to: short(list[i]) };
  }
  return best;
}

export function longestBreak(days: Summary['days']): { days: number; back: string } | undefined {
  const list = activeDays(days);
  let best: { days: number; back: string } | undefined;
  for (let i = 1; i < list.length; i++) {
    const gap = dayIndex(list[i]) - dayIndex(list[i - 1]) - 1;
    if (gap >= 2 && (!best || gap > best.days)) best = { days: gap, back: short(list[i]) };
  }
  return best;
}

export function daypart(hour: number): { name: string; line: string } {
  if (hour >= 5 && hour < 12) return { name: 'Morning maker', line: 'Coffee in, ideas out.' };
  if (hour >= 12 && hour < 17) return { name: 'Afternoon builder', line: 'Lunch, then launch.' };
  if (hour >= 17 && hour < 22) return { name: 'Evening shipper', line: 'The day job ends, the fun one starts.' };
  return { name: 'Night owl', line: 'The best ideas show up after midnight.' };
}

export function toolShares(sources: Summary['sources'], prompts: number): { name: string; share: number; label: string }[] {
  const merged: Record<string, number> = {};
  for (const [k, v] of Object.entries(sources) as [Source, { prompts: number }][]) {
    if (!v || v.prompts <= 0) continue;
    const name = k === 'claude-code-sdk' ? SOURCE_LABEL['claude-code'] : SOURCE_LABEL[k];
    merged[name] = (merged[name] ?? 0) + v.prompts;
  }
  return Object.entries(merged)
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => ({ name, share: pct(n / (prompts || 1)), label: n / (prompts || 1) < 0.005 ? '<1%' : `${pct(n / (prompts || 1))}%` }));
}

export function persona(p: { nightShare: number; weekendShare: number; streak: number; topShare: number; projects: number; toolShares: number[]; activeDays: number }): { name: string; line: string } {
  if (p.toolShares.filter((s) => s >= 10).length >= 3) return { name: 'The Polyglot', line: 'Different jobs, different agents. You used the right tool every time.' };
  if (p.nightShare >= 0.25) return { name: 'The Night Shift', line: 'When the house goes quiet, the commits get loud.' };
  if (p.weekendShare >= 0.3) return { name: 'The Weekend Warrior', line: 'Saturdays are for side projects.' };
  if (p.streak >= 30) return { name: 'The Marathoner', line: 'Day after day after day. Consistency is a superpower.' };
  if (p.topShare >= 0.6) return { name: 'The Deep Diver', line: 'One project got most of you, and it shows.' };
  if (p.projects >= 25) return { name: 'The Explorer', line: 'New folder, new idea. You were everywhere this year.' };
  if ((p.toolShares[0] ?? 0) >= 95 && p.activeDays >= 50) return { name: 'The Loyalist', line: 'One tool, all year. When it works, it works.' };
  return { name: 'The Builder', line: 'Steady weeks, real progress. You kept shipping.' };
}

export const BOOKS = [
  { title: 'The Machine Stops', words: 12_300 },
  { title: 'Animal Farm', words: 30_000 },
  { title: 'Candide', words: 30_000 },
  { title: 'The Great Gatsby', words: 47_000 },
  { title: 'A Canticle for Leibowitz', words: 83_500 },
  { title: 'Nineteen Eighty-Four', words: 89_000 },
  { title: 'The Hobbit', words: 95_000 },
  { title: 'To Kill a Mockingbird', words: 100_000 },
  { title: 'Pride and Prejudice', words: 122_000 },
  { title: 'Wool', words: 135_000 },
  { title: 'Jane Eyre', words: 185_000 },
  { title: 'Dune', words: 188_000 },
  { title: 'Moby-Dick', words: 206_000 },
  { title: 'the Foundation trilogy', words: 220_000 },
  { title: 'A Game of Thrones', words: 298_000 },
  { title: 'Don Quixote', words: 345_000 },
  { title: 'The Way of Kings', words: 384_000 },
  { title: 'Words of Radiance', words: 399_000 },
  { title: 'Oathbringer', words: 455_000 },
  { title: 'Rhythm of War', words: 456_000 },
  { title: 'The Lord of the Rings', words: 481_000 },
  { title: 'War and Peace', words: 587_000 },
  { title: 'the whole Harry Potter series', words: 1_084_000 },
  { title: 'the first four Stormlight Archive books', words: 1_694_000 },
];

export interface Book {
  title: string;
  times?: number;
  percent?: number;
}

const ratio = (words: number, book: number) => {
  const r = words / book;
  return r < 10 ? Math.round(r * 10) / 10 : Math.round(r);
};

export function pickBook(words: number, seed: string): Book {
  const fits = BOOKS.filter((b) => words / b.words >= 2 && words / b.words < 1000);
  if (!fits.length) {
    const smallest = BOOKS[0];
    if (words < smallest.words * 2) return words >= smallest.words ? { title: smallest.title, times: ratio(words, smallest.words) } : { title: smallest.title, percent: Math.max(1, Math.round((words / smallest.words) * 100)) };
    const largest = BOOKS[BOOKS.length - 1];
    return { title: largest.title, times: ratio(words, largest.words) };
  }
  const hash = [...seed].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const b = fits[hash % fits.length];
  return { title: b.title, times: ratio(words, b.words) };
}

export function compact(n: number): string {
  for (const [div, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (n >= div) return `${(n / div).toFixed(1).replace(/\.0$/, '')}${unit}`;
  }
  return String(Math.round(n));
}

export function story(s: Summary): SlideData {
  const months = Array(12).fill(0);
  let weekend = 0;
  const perWeekday = Array(7).fill(0);
  let bestDay = { date: '', prompts: 0 };
  for (const [day, [p]] of Object.entries(s.days)) {
    months[+day.slice(5, 7) - 1] += p;
    const wd = weekday(day);
    perWeekday[wd] += p;
    if (wd === 0 || wd === 6) weekend += p;
    if (p > bestDay.prompts) bestDay = { date: short(day), prompts: p };
  }
  const peakIndex = months.indexOf(Math.max(...months));
  const peakHour = s.hours.indexOf(Math.max(...s.hours));
  const nightPrompts = [22, 23, 0, 1, 2, 3, 4].reduce((n, h) => n + s.hours[h], 0);
  const modelTotal = Object.values(s.models).reduce((a, b) => a + b, 0);
  const merged: Record<string, number> = {};
  for (const [id, n] of Object.entries(s.models)) merged[prettyModel(id)] = (merged[prettyModel(id)] ?? 0) + n;
  const models = Object.entries(merged).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => ({ name, share: modelTotal ? pct(n / modelTotal) : 0 }));
  const tools = Object.entries(s.tools).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, calls]) => ({ name, calls }));
  const streak = longestStreak(s.days);
  const brk = longestBreak(s.days);
  const moments: SlideData['moments'] = [];
  if (s.first) moments.push({ label: 'Your first prompt', value: `${short(s.first)} at ${clock(s.first.slice(11))}`, detail: '' });
  if (s.night) moments.push({ label: 'Your latest night', value: clock(s.night.slice(11)), detail: `on ${short(s.night)}` });
  if (brk) moments.push({ label: 'Your longest break', value: `${brk.days} days off`, detail: `You came back on ${brk.back}.` });
  const readTokens = s.tokens[0] + s.tokens[2] + s.tokens[3];
  const sourcesLine = s.machines > 1 ? `across ${s.machines} machines` : undefined;
  return {
    year: s.year,
    machines: s.machines,
    prompts: s.prompts,
    activeDays: s.activeDays,
    sessions: s.sessions,
    months,
    peakMonth: { name: MONTHS[peakIndex], prompts: months[peakIndex], index: peakIndex },
    linesAdded: s.lines[0],
    linesRemoved: s.lines[1],
    hours: s.hours,
    peakHour,
    peakHourLabel: hourLabel(peakHour),
    daypart: daypart(peakHour),
    weekdayShare: pct(1 - weekend / (s.prompts || 1)),
    topWeekday: WEEKDAYS[perWeekday.indexOf(Math.max(...perWeekday))],
    streak,
    bestDay,
    models,
    modelsLine: models.length >= 3 && models[0].share - models[2].share <= 1 ? 'A three-way tie at the top.' : `${models[0]?.name ?? 'Claude'} led the way.`,
    tokensLabel: compact(s.tokens.reduce((a, b) => a + b, 0)),
    cacheShare: readTokens ? pct(s.tokens[2] / readTokens) : 0,
    words: Math.round(s.tokens[1] * 0.75),
    book: pickBook(Math.round(s.tokens[1] * 0.75), `${s.year}:${s.prompts}:${s.tokens[1]}`),
    tools,
    toolCalls: Object.values(s.tools).reduce((a, b) => a + b, 0),
    moments,
    persona: persona({ nightShare: nightPrompts / (s.prompts || 1), weekendShare: weekend / (s.prompts || 1), streak: streak.days, topShare: s.projects.topShare, projects: s.projects.count, toolShares: toolShares(s.sources, s.prompts).map((t) => t.share), activeDays: s.activeDays }),
    agents: toolShares(s.sources, s.prompts).slice(0, 6),
    projectsLine: s.projects.count > 1 ? `${s.projects.count} projects, and one of them took ${pct(s.projects.topShare)}% of your prompts.` : undefined,
    prs: s.prs,
    sourcesLine,
  };
}
