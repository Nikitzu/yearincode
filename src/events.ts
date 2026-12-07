export type Source = 'claude-code' | 'claude-code-sdk' | 'pi' | 'claude-app' | 'cowork' | 'codex' | 'opencode' | 'cursor' | 'gemini-cli';

export interface Event {
  source: Source;
  session: string;
  at: Date;
  kind: 'prompt' | 'reply' | 'activity' | 'pr';
  project?: string;
  model?: string;
  provider?: string;
  tokens?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  tools?: string[];
  lines?: { added: number; removed: number };
  pr?: string;
}

export interface ReadReport {
  skippedLines: number;
  files: number;
}

export interface Survey {
  count: number;
  unit: string;
  first?: Date;
  last?: Date;
}

export interface Reader {
  name: string;
  label: string;
  hint: string;
  defaultPaths(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, home: string): string[];
  read(dir: string, report: ReadReport, since?: Date): AsyncGenerator<Event>;
  survey?(dir: string): Promise<Survey | undefined>;
}
