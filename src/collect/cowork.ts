import { posix, win32 } from 'node:path';
import type { Reader } from '../events.js';
import { readClaudeCodeLike } from './claude-code.js';

export const cowork: Reader = {
  name: 'cowork',
  label: 'Cowork',
  hint: 'Cowork sessions in the Claude desktop app, when it keeps their logs on this computer. Move it with --path cowork=<folder>.',
  defaultPaths(platform, env, home) {
    const { join } = platform === 'win32' ? win32 : posix;
    if (platform === 'darwin') return [join(home, 'Library', 'Application Support', 'Claude', 'local-agent-mode-sessions')];
    if (platform === 'win32') return [join(env.APPDATA || join(home, 'AppData', 'Roaming'), 'Claude', 'local-agent-mode-sessions')];
    return [join(env.XDG_CONFIG_HOME || join(home, '.config'), 'Claude', 'local-agent-mode-sessions')];
  },
  read(dir, report, since) {
    return readClaudeCodeLike(dir, report, since, () => 'cowork');
  },
};
