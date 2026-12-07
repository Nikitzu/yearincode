import { test } from 'node:test';
import assert from 'node:assert/strict';
import { story, prettyModel, longestStreak, longestBreak, daypart, persona } from '../src/story.js';
import { summarize, type Summary } from '../src/stats/summarize.js';
import { demoStats } from '../src/demo.js';

const days = (list: [string, number][]) => Object.fromEntries(list.map(([d, n]) => [d, [n, n] as [number, number]]));

test('story: model names read like people say them', () => {
  assert.equal(prettyModel('claude-opus-4-8'), 'Opus 4.8');
  assert.equal(prettyModel('claude-sonnet-5-5'), 'Sonnet 5.5');
  assert.equal(prettyModel('claude-opus-5'), 'Opus 5');
  assert.equal(prettyModel('claude-3-5-sonnet-20241022'), 'Sonnet 3.5');
  assert.equal(prettyModel('claude-haiku-4-5-20251001'), 'Haiku 4.5');
  assert.equal(prettyModel('gpt-x'), 'gpt-x');
});

test('story: longest streak of consecutive active days', () => {
  const s = longestStreak(days([['2026-01-01', 1], ['2026-01-02', 2], ['2026-01-03', 1], ['2026-01-05', 9], ['2026-01-06', 1]]));
  assert.deepEqual(s, { days: 3, from: 'Jan 1', to: 'Jan 3' });
});

test('story: longest break between active days, with the return date', () => {
  const b = longestBreak(days([['2026-01-01', 1], ['2026-01-02', 1], ['2026-01-09', 1], ['2026-01-11', 1]]));
  assert.deepEqual(b, { days: 6, back: 'Jan 9' });
});

test('story: daypart follows the peak hour', () => {
  assert.equal(daypart(9).name, 'Morning maker');
  assert.equal(daypart(14).name, 'Afternoon builder');
  assert.equal(daypart(19).name, 'Evening shipper');
  assert.equal(daypart(1).name, 'Night owl');
});

test('story: persona picks the first rule that fits', () => {
  const base = { nightShare: 0, weekendShare: 0, streak: 3, topShare: 0.2, projects: 5 };
  assert.equal(persona({ ...base, nightShare: 0.3 }).name, 'The Night Shift');
  assert.equal(persona({ ...base, weekendShare: 0.35 }).name, 'The Weekend Warrior');
  assert.equal(persona({ ...base, streak: 40 }).name, 'The Marathoner');
  assert.equal(persona({ ...base, topShare: 0.7 }).name, 'The Deep Diver');
  assert.equal(persona({ ...base, projects: 40 }).name, 'The Explorer');
  assert.equal(persona(base).name, 'The Builder');
});

test('story: every slide value is present for demo data', () => {
  const d = story(summarize([demoStats()]));
  assert.equal(d.months.length, 12);
  assert.equal(d.hours.length, 24);
  assert.ok(d.peakMonth.prompts === Math.max(...d.months));
  assert.ok(d.models.length >= 1 && d.models.length <= 5);
  assert.ok(d.tools.length >= 1 && d.tools.length <= 5);
  assert.equal(d.tools[0].calls, Math.max(...d.tools.map((t) => t.calls)));
  assert.match(d.tokensLabel, /^\d+(\.\d)?[KMB]?$/);
  assert.ok(d.moments.length >= 1 && d.moments.length <= 3);
  assert.ok(d.persona.name.startsWith('The '));
  assert.match(d.weekdayShare.toString(), /^\d+$/);
  assert.ok(d.words > 0 && d.book.title.length > 0);
});

test('story: sources line appears only with more than one source or machine', () => {
  const one = story(summarize([{ ...demoStats(), sessions: demoStats().sessions.map((s) => ({ ...s, source: 'claude-code' as const })) }]));
  assert.equal(one.sourcesLine, undefined);
  const two = story(summarize([demoStats(), { ...demoStats(2026), machine: 'linux-0001', sessions: [] }]));
  assert.match(two.sourcesLine!, /2 machines/);
});

test('story: the book comparison is a real book, stable for the same stats', async () => {
  const { pickBook, BOOKS } = await import('../src/story.js');
  const a = pickBook(59_000_000, 'seed-1');
  assert.deepEqual(a, pickBook(59_000_000, 'seed-1'));
  assert.ok(BOOKS.some((b) => b.title === a.title));
  assert.ok((a.times ?? 0) >= 2, 'times ' + a.times);
  const tiny = pickBook(5_000, 'seed-1');
  assert.ok(tiny.percent !== undefined && tiny.percent < 100, JSON.stringify(tiny));
  assert.equal(pickBook(20_000, 'seed-1').times, 1.6);
});

test('story: projects line never names a project', () => {
  const d = story(summarize([demoStats()]));
  assert.match(d.projectsLine!, /^\d+ projects, and one of them took \d+% of your prompts\.$/);
});
