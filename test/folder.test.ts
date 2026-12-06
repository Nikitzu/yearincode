import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { detectSyncedFolders } from '../src/sync/folder.js';

test('folder: finds iCloud Drive, Dropbox, Google Drive, OneDrive and Syncthing folders', () => {
  const home = mkdtempSync(join(tmpdir(), 'yic-home-'));
  for (const p of ['Library/Mobile Documents/com~apple~CloudDocs', 'Library/CloudStorage/Dropbox', 'Library/CloudStorage/GoogleDrive-me@example.com/My Drive', 'Library/CloudStorage/OneDrive-Personal', 'Sync']) mkdirSync(join(home, p), { recursive: true });
  const found = detectSyncedFolders(home, 'darwin', {});
  assert.deepEqual(found.map((f) => f.name), ['iCloud Drive', 'Dropbox', 'Google Drive', 'OneDrive', 'Syncthing']);
  assert.ok(found.every((f) => f.path.endsWith('yearincode')));
});

test('folder: nothing found means an empty list', () => {
  assert.deepEqual(detectSyncedFolders(mkdtempSync(join(tmpdir(), 'yic-home-')), 'linux', {}), []);
});

test('first-run: the choice is saved, and in several-machines mode export writes into the folder', () => {
  const config = mkdtempSync(join(tmpdir(), 'yic-cfg-'));
  const shared = join(mkdtempSync(join(tmpdir(), 'yic-shared-')), 'yearincode');
  const env = { ...process.env, YEARINCODE_CONFIG_DIR: config };
  execFileSync(process.execPath, ['dist/cli.js', 'setup', '--machines', 'several', '--folder', shared], { env });
  const saved = JSON.parse(readFileSync(join(config, 'config.json'), 'utf8'));
  assert.deepEqual(saved, { machines: 'several', folder: shared });
  execFileSync(process.execPath, ['dist/cli.js', 'export', '--year', '2026', '--name', 'mac-aaaa', '--path', 'claude-code=test/fixtures/claude-code'], { env });
  execFileSync(process.execPath, ['dist/cli.js', 'export', '--year', '2026', '--name', 'mac-aaaa', '--path', 'claude-code=test/fixtures/claude-code'], { env });
  assert.deepEqual(readdirSync(shared), ['mac-aaaa.yic.json']);
});

test('first-run: this-machine mode keeps export in the current folder', () => {
  const config = mkdtempSync(join(tmpdir(), 'yic-cfg-'));
  const env = { ...process.env, YEARINCODE_CONFIG_DIR: config };
  execFileSync(process.execPath, ['dist/cli.js', 'setup', '--machines', 'one'], { env });
  assert.deepEqual(JSON.parse(readFileSync(join(config, 'config.json'), 'utf8')), { machines: 'one' });
});
