import { spawn, spawnSync } from 'node:child_process';
import type { Writable } from 'node:stream';
import { FPS } from '../slides/layout.js';

const INSTALL: Record<string, string> = {
  darwin: 'brew install ffmpeg',
  win32: 'winget install --id Gyan.FFmpeg',
  linux: 'sudo apt install ffmpeg   (or: sudo dnf install ffmpeg)',
};

export function checkFfmpeg(bin = 'ffmpeg'): void {
  const r = spawnSync(bin, ['-version'], { stdio: 'ignore' });
  if (r.error || r.status !== 0) {
    throw new Error(`ffmpeg is needed to make the video and was not found. Install it with: ${INSTALL[process.platform] ?? INSTALL.linux}`);
  }
}

export interface Encoder {
  write(frame: Buffer): Promise<void>;
  finish(): Promise<void>;
}

export function startEncoder(out: string, bin = 'ffmpeg'): Encoder {
  const ff = spawn(bin, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  ff.stderr.on('data', (d) => (stderr += d));
  const done = new Promise<void>((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed (${code}): ${stderr.trim()}`))));
  });
  const stdin = ff.stdin as Writable;
  return {
    write: (frame) => new Promise((resolve, reject) => (stdin.write(frame, (err) => (err ? reject(err) : resolve())))),
    async finish() {
      stdin.end();
      await done;
    },
  };
}
