import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

test('doctor distinguishes a Codex cache from a checkout with missing links', t => {
  const home = mkdtempSync(join(tmpdir(), 'brooks doctor '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = fileURLToPath(new URL('../', import.meta.url));
  const cache = join(home, 'plugins/cache/example-market/brooks-lint/3.0.0');
  for (const file of ['scripts/doctor.mjs', 'scripts/modes.mjs', '.nvmrc', 'package.json',
    'docs/research/logic-lens-009/lean-toolchain', '.codex-plugin', 'skills']) {
    cpSync(join(root, file), join(cache, file), { recursive: true });
  }
  const run = (codexHome, ...args) => spawnSync(process.execPath,
    [join(cache, 'scripts/doctor.mjs'), ...args], {
      cwd: home, encoding: 'utf8', env: { ...process.env, CODEX_HOME: codexHome },
    });
  const installed = run(home);
  assert.equal(installed.status, 0, installed.stdout + installed.stderr);
  assert.match(installed.stdout, /OK Codex plugin/);
  const checkout = run(join(home, 'other'));
  assert.equal(checkout.status, 1);
  assert.match(checkout.stdout, /FAIL Codex .*must link/);
  assert.equal(run(join(home, 'other'), '--plugin', cache).status, 0);
  assert.notEqual(run(home, '--plugin').status, 0);
  for (const path of ['skills/brooks-test', 'skills/_shared/common.md',
    'skills/brooks-verify/scripts/run.mjs', '.codex-plugin/plugin.json']) {
    rmSync(join(cache, path), { recursive: true });
    const broken = run(home);
    assert.equal(broken.status, 1);
    assert.ok(broken.stdout.includes('FAIL Codex') && broken.stdout.includes(path), broken.stdout);
    cpSync(join(root, path), join(cache, path), { recursive: true });
  }
  writeFileSync(join(cache, '.codex-plugin/plugin.json'), JSON.stringify({
    name: 'brooks-lint', skills: './.agents/skills/', version: '3.0.0',
  }));
  assert.equal(run(home).status, 1);
});
