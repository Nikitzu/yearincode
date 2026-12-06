import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('sources: lists every source with what was found and how to change it', () => {
  const out = execFileSync(process.execPath, ['dist/cli.js', 'sources', '--path', 'claude-code=test/fixtures/claude-code', '--path', 'pi=test/fixtures/pi'], { encoding: 'utf8', env: { ...process.env, HOME: '/nonexistent', USERPROFILE: '/nonexistent' } });
  assert.match(out, /Claude Code.*test\/fixtures\/claude-code.*2 log files/);
  assert.match(out, /pi.*test\/fixtures\/pi.*1 log file/);
  assert.match(out, /--path claude-code=/);
  assert.match(out, /PI_CODING_AGENT_DIR/);
  assert.match(out, /Claude app.*--claude-export/);
  assert.match(out, /Cowork/);
});

test('sources: an unknown --path source is refused', () => {
  assert.throws(() => execFileSync(process.execPath, ['dist/cli.js', 'sources', '--path', 'nope=/x'], { stdio: 'pipe' }), /source one of/);
});
