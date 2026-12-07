import { createHash } from 'node:crypto';
import type { MachineStats, SessionStats } from './stats/schema.js';

function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

const TOOLS = ['Bash', 'Read', 'Edit', 'Write', 'Grep', 'Glob', 'WebSearch'];
const TOOLS_BY_SOURCE: [SessionStats['source'], number, string[], string][] = [
  ['claude-code', 0.62, ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-opus-5'], 'anthropic'],
  ['codex', 0.16, ['gpt-5.5', 'gpt-5.2-codex'], 'openai'],
  ['cursor', 0.1, ['claude-4.5-sonnet', 'gpt-5.5'], 'cursor'],
  ['gemini-cli', 0.06, ['gemini-3-pro', 'gemini-3-flash'], 'google'],
  ['opencode', 0.06, ['claude-sonnet-5-5', 'gpt-5.5'], 'opencode'],
];

function pickSource(x: number): [SessionStats['source'], string[], string] {
  let acc = 0;
  for (const [s, w, models, provider] of TOOLS_BY_SOURCE) {
    acc += w;
    if (x < acc) return [s, models, provider];
  }
  return [TOOLS_BY_SOURCE[0][0], TOOLS_BY_SOURCE[0][2], TOOLS_BY_SOURCE[0][3]];
}
const pad = (n: number) => String(n).padStart(2, '0');

export function demoStats(year = 2026): MachineStats {
  const r = rng(42);
  const sessions: SessionStats[] = [];
  for (let i = 0; i < 480; i++) {
    const month = 1 + Math.floor(r() * 11);
    const day = 1 + Math.floor(r() * 28);
    const hour = Math.min(23, 7 + Math.floor(r() * r() * 17));
    const date = `${year}-${pad(month)}-${pad(day)}`;
    const prompts = 5 + Math.floor(r() * 60);
    const tokensOut = prompts * (800 + Math.floor(r() * 4000));
    const [source, models, providerHint] = pickSource(r());
    const model = models[Math.floor(r() * models.length)];
    const provider = model.startsWith('claude') ? 'anthropic' : model.startsWith('gpt') ? 'openai' : model.startsWith('gemini') ? 'google' : providerHint;
    const tools: Record<string, number> = {};
    for (const t of TOOLS) {
      const n = Math.floor(r() * r() * prompts * (t === 'Bash' ? 6 : 2));
      if (n) tools[t] = n;
    }
    sessions.push({
      id: createHash('sha256').update('demo' + i).digest('hex'),
      source,
      project: createHash('sha256').update('p' + Math.floor(r() * r() * 30)).digest('hex').slice(0, 12),
      days: { [date]: [prompts, prompts * 4] },
      hours: { [String(hour)]: prompts },
      models: { [model]: tokensOut + prompts * 300 },
      providers: { [model]: provider },
      tools,
      tokens: [prompts * 300, tokensOut, prompts * 90000, prompts * 4000],
      lines: [prompts * (10 + Math.floor(r() * 40)), prompts * Math.floor(r() * 12)],
      prs: r() < 0.3 ? [createHash('sha256').update('pr' + i).digest('hex').slice(0, 12)] : [],
      first: `${date}T${pad(hour)}:${pad(Math.floor(r() * 60))}`,
    });
  }
  return { schema: 2, tool: 'yearincode', machine: 'demo-0000', year, generatedAt: `${year}-12-06T12:00:00.000Z`, sessions };
}
