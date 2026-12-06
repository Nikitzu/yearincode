import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startCollector, sendStats } from '../src/sync/lan.js';
import { newCode, keyFor } from '../src/sync/code.js';
import { demoStats } from '../src/demo.js';

const statsFile = () => {
  const p = join(mkdtempSync(join(tmpdir(), 'yic-s-')), 'mac-aaaa.yic.json');
  writeFileSync(p, JSON.stringify({ ...demoStats(), machine: 'mac-aaaa' }));
  return p;
};

test('lan: codes are three words and two digits, and the key depends on the code', () => {
  const a = newCode();
  assert.match(a, /^[a-z]+-[a-z]+-[a-z]+-\d{2}$/);
  assert.notDeepEqual(keyFor(a), keyFor(a.replace(/\d{2}$/, (d) => String((Number(d) + 1) % 100).padStart(2, '0'))));
});

test('lan: a sender with the right code delivers the stats file', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'yic-c-'));
  const code = newCode();
  const c = await startCollector({ code, folder, port: 0, broadcast: false, timeoutMs: 10000 });
  try {
    const got = new Promise<string>((resolve) => c.on('received', resolve));
    await sendStats({ code, file: statsFile(), to: `127.0.0.1:${c.port}` });
    assert.equal(await got, 'mac-aaaa');
    assert.deepEqual(readdirSync(folder), ['mac-aaaa.yic.json']);
    assert.equal(JSON.parse(readFileSync(join(folder, 'mac-aaaa.yic.json'), 'utf8')).machine, 'mac-aaaa');
  } finally {
    c.close();
  }
});

test('lan: a wrong code is rejected and nothing is written', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'yic-c-'));
  const c = await startCollector({ code: newCode(), folder, port: 0, broadcast: false, timeoutMs: 10000 });
  try {
    await assert.rejects(sendStats({ code: 'wrong-code-here-00', file: statsFile(), to: `127.0.0.1:${c.port}` }), /rejected/);
    assert.deepEqual(readdirSync(folder), []);
  } finally {
    c.close();
  }
});

test('lan: an oversized upload is rejected', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'yic-c-'));
  const code = newCode();
  const c = await startCollector({ code, folder, port: 0, broadcast: false, timeoutMs: 10000, maxBytes: 1000 });
  try {
    await assert.rejects(sendStats({ code, file: statsFile(), to: `127.0.0.1:${c.port}` }), /rejected/);
    assert.deepEqual(readdirSync(folder), []);
  } finally {
    c.close();
  }
});

test('lan: the collector stops by itself after its time limit', async () => {
  const c = await startCollector({ code: newCode(), folder: mkdtempSync(join(tmpdir(), 'yic-c-')), port: 0, broadcast: false, timeoutMs: 200 });
  await new Promise<void>((resolve) => c.on('closed', () => resolve()));
});
