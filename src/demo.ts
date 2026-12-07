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
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-opus-5', 'claude-haiku-5-5'];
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
    const model = MODELS[Math.floor(r() * r() * MODELS.length)];
    const tools: Record<string, number> = {};
    for (const t of TOOLS) {
      const n = Math.floor(r() * r() * prompts * (t === 'Bash' ? 6 : 2));
      if (n) tools[t] = n;
    }
    sessions.push({
      id: createHash('sha256').update('demo' + i).digest('hex'),
      source: r() < 0.8 ? 'claude-code' : r() < 0.5 ? 'claude-code-sdk' : 'pi',
      project: createHash('sha256').update('p' + Math.floor(r() * r() * 30)).digest('hex').slice(0, 12),
      days: { [date]: [prompts, prompts * 4] },
      hours: { [String(hour)]: prompts },
      models: { [model]: tokensOut + prompts * 300 },
      tools,
      tokens: [prompts * 300, tokensOut, prompts * 90000, prompts * 4000],
      lines: [prompts * (10 + Math.floor(r() * 40)), prompts * Math.floor(r() * 12)],
      prs: r() < 0.3 ? [createHash('sha256').update('pr' + i).digest('hex').slice(0, 12)] : [],
      first: `${date}T${pad(hour)}:${pad(Math.floor(r() * 60))}`,
    });
  }
  return { schema: 2, tool: 'yearincode', machine: 'demo-0000', year, generatedAt: `${year}-12-06T12:00:00.000Z`, sessions };
}
