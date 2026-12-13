import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('doctor reports a mismatched Lean and enforces the CI flag from any directory', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-doctor-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'lean'), '#!/bin/sh\necho "Lean (version 0.0.0, test)"\n', { mode: 0o755 });
  const script = fileURLToPath(new URL('./doctor.mjs', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, PATH: cwd + delimiter + process.env.PATH },
  });
  const optional = run();
  assert.equal(optional.status, 0, optional.stdout);
  assert.match(optional.stdout, /OPTIONAL lean/);
  const required = run('--require-lean');
  assert.equal(required.status, 1);
  assert.match(required.stdout, /FAIL lean/);
  assert.notEqual(run('--require-lena').status, 0);
});
