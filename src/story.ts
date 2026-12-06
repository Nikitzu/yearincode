import type { Summary } from './stats/summarize.js';

export interface SlideData {
  year: number;
  machines: number;
  prompts: number;
  activeDays: number;
  sessions: number;
}

export function story(s: Summary): SlideData {
  return { year: s.year, machines: s.machines, prompts: s.prompts, activeDays: s.activeDays, sessions: s.sessions };
}
