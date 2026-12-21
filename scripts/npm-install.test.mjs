import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const cli = path.join(root, 'bin/brooks-lint.mjs');
const platforms = {
  opencode: ['.config/opencode/skills', '.opencode/skills'], cursor: ['.cursor/skills', '.cursor/skills'],
  windsurf: ['.codeium/windsurf/skills', '.windsurf/skills'], antigravity: ['.gemini/skills', '.agent/skills'],
  pi: ['.pi/agent/skills', '.pi/skills'], kiro: ['.kiro/skills', '.kiro/skills'],
  copilot: ['.copilot/skills', '.github/skills'], droid: ['.factory/skills', '.factory/skills'],
  dsh: ['.dsh/skills', '.dsh/skills'], gemini: ['.gemini/skills', '.gemini/skills'],
  codex: ['.codex/skills', '.codex/skills'], claude: ['.claude/skills', '.claude/skills'],
  agents: ['.agents/skills', '.agents/skills'], bob: ['.bob/skills', '.bob/skills'],
};
async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'brooks-npm-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const home = path.join(dir, 'home'), cwd = path.join(dir, 'project');
  await mkdir(home); await mkdir(cwd);
  const env = { ...process.env, HOME: home, USERPROFILE: home, DSH_HOME: '' };
  return { dir, home, cwd, env, run: (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, env, encoding: 'utf8' }) };
}
async function verifySkills(dest) {
  const sourceEntries = await readdir(path.join(root, 'skills'));
  for (const entry of sourceEntries) {
    const file = entry === '_shared' ? 'common.md' : 'SKILL.md';
    assert.equal(await readFile(path.join(dest, entry, file), 'utf8'), await readFile(path.join(root, 'skills', entry, file), 'utf8'));
  }
  assert.deepEqual(await readFile(path.join(dest, 'brooks-test/numeric.md')),
    await readFile(path.join(root, 'skills/brooks-test/numeric.md')));
  assert.deepEqual(await readFile(path.join(dest, '_shared/checks.mjs')),
    await readFile(path.join(root, 'skills/_shared/checks.mjs')));
  assert.ok((await readFile(path.join(dest, '_shared/common.md'), 'utf8')).length);
}
async function verifyInstalledHealthHelper(dest, fixture) {
  const relative = 'brooks-health/scripts/score-dashboard.mjs';
  assert.equal(await readFile(path.join(dest, relative), 'utf8'), await readFile(path.join(root, 'skills', relative), 'utf8'));
  assert.equal(await readFile(path.join(dest, 'brooks-health/score-ledger.md'), 'utf8'), await readFile(path.join(root, 'skills/brooks-health/score-ledger.md'), 'utf8'));
  const ledger = path.join(fixture.cwd, 'health-ledger.json'), report = path.join(fixture.cwd, 'health-report.md');
  await writeFile(ledger, JSON.stringify({ hasDiff: true, dimensions: {
    pr: { status: 'assessed', findings: [{ id: 'P1', risk: 'R1', severity: 'warning' }] },
    architecture: { status: 'assessed', findings: [] }, debt: { status: 'assessed', findings: [] }, test: { status: 'assessed', findings: [] },
  } }));
  const run = (...args) => spawnSync(process.execPath, [path.join(dest, relative), ...args], { cwd: fixture.cwd, env: fixture.env, encoding: 'utf8' });
  const rendered = run('render', ledger);
  assert.equal(rendered.status, 0, rendered.stderr);
  // Balanced PR 95 and three clean dimensions: 98.75 rounds once to 99.
  assert(rendered.stdout.startsWith('**Composite Score:** 99/100\n'));
  await writeFile(report, rendered.stdout);
  const checked = run('check', ledger, report);
  assert.equal(checked.status, 0, checked.stderr);
  assert.equal(JSON.parse(checked.stdout).valid, true);
  await writeFile(report, rendered.stdout.replace('99/100', '98/100'));
  assert.notEqual(run('check', ledger, report).status, 0);
}
test('every canonical global and project mapping installs flat bundled skills', async t => {
  const f = await fixture(t);
  const list = f.run('--list'); assert.equal(list.status, 0, list.stderr);
  assert.deepEqual(list.stdout.trim().replace('Supported platforms: ', '').split(' '), Object.keys(platforms));
  for (const [platform, mapping] of Object.entries(platforms)) {
    for (const [scope, base] of [[0, f.home], [1, f.cwd]]) {
      const result = f.run('install', platform, ...(scope ? ['--project'] : []));
      assert.equal(result.status, 0, `${platform}: ${result.stderr}`);
      await verifySkills(path.join(base, mapping[scope]));
    }
  }
});
test('DSH_HOME override and custom destination preserve unrelated files', async t => {
  const f = await fixture(t); f.env.DSH_HOME = path.join(f.dir, 'custom-dsh');
  assert.equal(f.run('install', 'dsh').status, 0); await verifySkills(path.join(f.env.DSH_HOME, 'skills'));
  const custom = path.join(f.dir, 'custom'); await mkdir(custom); await writeFile(path.join(custom, 'mine.txt'), 'preserve');
  assert.equal(f.run('install', '--dir', custom).status, 0); await verifySkills(custom);
  assert.equal(await readFile(path.join(custom, 'mine.txt'), 'utf8'), 'preserve');
  assert.equal(f.run('install', 'cursor', '--project', '--dir', '../relative').status, 0);
  await verifySkills(path.join(f.dir, 'relative'));
});
test('help, list and version do not install anything', async t => {
  const f = await fixture(t);
  for (const args of [[], ['--help'], ['-h'], ['list'], ['--list'], ['install', '--list'], ['install', '--help'], ['install', '-h'], ['--version'], ['-v']]) {
    const result = f.run(...args); assert.equal(result.status, 0, result.stderr);
  }
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(f.run('--version').stdout.trim(), pkg.version);
  assert.deepEqual(await readdir(f.home), []); assert.deepEqual(await readdir(f.cwd), []);
});
test('init validates the preset and never replaces files or follows existing links', async t => {
  for (const preset of ['balanced', 'strict', 'legacy-friendly']) {
    const f = await fixture(t);
    const file = path.join(f.cwd, '.brooks-lint.yaml');
    for (const args of [['--strictness', 'unknown'], ['--strictness'], ['--project'], ['--strictness', preset, '--force']]) {
      assert.notEqual(f.run('init', ...args).status, 0);
    }
    assert.deepEqual(await readdir(f.cwd), []);
    const result = preset === 'balanced' ? f.run('init') : f.run('init', '--strictness', preset);
    assert.equal(result.status, 0, result.stderr);
    const config = await readFile(file, 'utf8');
    assert.deepEqual(config.split('\n').filter(line => line && !line.startsWith('#')), ['version: 1', 'strictness: ' + preset]);
    await writeFile(file, 'local settings');
    assert.notEqual(f.run('init').status, 0);
    assert.equal(await readFile(file, 'utf8'), 'local settings');
    await rm(file);
    await symlink(path.join(f.home, 'missing'), file);
    assert.notEqual(f.run('init').status, 0);
    assert.deepEqual(await readdir(f.home), []);
  }
});
test('invalid arguments fail before writing', async t => {
  const f = await fixture(t); const dest = path.join(f.dir, 'must-not-exist');
  for (const args of [['install'], ['install', 'bogus'], ['install', '--dir'], ['install', '--dir', '--project'], ['install', 'cursor', 'codex'], ['install', 'cursor', '--unknown'], ['install', '--dir', dest, '--bad'], ['install', 'bogus', '--dir', dest], ['list', '--project'], ['install', 'cursor', '--project', '--project']]) {
    assert.notEqual(f.run(...args).status, 0, JSON.stringify(args));
  }
  assert.deepEqual((await readdir(f.dir)).sort(), ['home', 'project']);
  assert.deepEqual(await readdir(f.home), []); assert.deepEqual(await readdir(f.cwd), []);
});
test('source overlap and symlink aliases are rejected', async t => {
  const f = await fixture(t); const source = path.join(root, 'skills');
  for (const dest of [source, path.join(source, 'child'), root]) assert.notEqual(f.run('install', '--dir', dest).status, 0);
  const alias = path.join(f.dir, 'alias'); await symlink(source, alias, 'dir');
  assert.notEqual(f.run('install', '--dir', path.join(alias, 'child')).status, 0);
  const dest = path.join(f.dir, 'dest'); await mkdir(dest); await symlink(path.join(source, 'brooks-review'), path.join(dest, 'brooks-review'), 'dir');
  assert.notEqual(f.run('install', '--dir', dest).status, 0);
});
test('npm packed artifact can install without repository files or network', async t => {
  const f = await fixture(t);
  const packed = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--cache', path.join(f.dir, 'npm-cache'), '--pack-destination', f.dir], { cwd: root, encoding: 'utf8' }));
  const unpack = path.join(f.dir, 'unpack'); await mkdir(unpack);
  execFileSync('tar', ['-xzf', path.join(f.dir, packed[0].filename), '-C', unpack]);
  execFileSync(process.execPath, [path.join(unpack, 'package/bin/brooks-lint.mjs'), 'init'], { cwd: f.cwd, env: f.env });
  assert.match(await readFile(path.join(f.cwd, '.brooks-lint.yaml'), 'utf8'), /^strictness: balanced$/m);
  const result = spawnSync(process.execPath, [path.join(unpack, 'package/bin/brooks-lint.mjs'), 'install', 'agents'], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); await verifySkills(path.join(f.home, '.agents/skills'));
  const codex = spawnSync(process.execPath, [path.join(unpack, 'package/bin/brooks-lint.mjs'), 'install', 'codex'], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
  assert.equal(codex.status, 0, codex.stderr);
  assert.equal(await readFile(path.join(f.home, '.codex/AGENTS.md'), 'utf8'),
    await readFile(path.join(root, 'docs/codex-review-routing.md'), 'utf8'));
  await rm(unpack, { recursive: true, force: true });
  const installed = path.join(f.home, '.agents/skills');
  await verifyInstalledHealthHelper(installed, f);
  // Verify the packaged checker, models and proof templates after removing the unpacked source.
  const scripts = 'brooks-verify/scripts';
  for (const file of await readdir(path.join(root, 'skills', scripts), { withFileTypes: true })) {
    if (!file.isFile()) continue;
    assert.deepEqual(await readFile(path.join(installed, scripts, file.name)),
      await readFile(path.join(root, 'skills', scripts, file.name)), file.name);
  }
  await t.test('installed Verify certifies both sides of the shipping boundary', async t => {
    if (spawnSync('lean', ['--version']).error?.code === 'ENOENT') {
      t.skip('Lean 4 is required to replay the installed checker');
      return;
    }
    const checker = path.join(installed, scripts, 'lean_review.py');
    const source = path.join(f.cwd, 'shipping.py');
    const contract = path.join(f.cwd, 'shipping.contract.json');
    await writeFile(contract, JSON.stringify({
      function: 'free_shipping', parameter: 'subtotal', reference: 'Shipping policy §2', predicate: 'subtotal >= 5000',
    }));
    for (const [op, status, exit] of [['>', 'counterexample', 1], ['>=', 'verified', 0]]) {
      await writeFile(source, `def free_shipping(subtotal):\n    return subtotal ${op} 5000\n`);
      const run = spawnSync('python3', ['-I', checker, source, contract], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
      assert.equal(run.status, exit, run.stdout + run.stderr);
      const report = JSON.parse(run.stdout);
      assert.equal(report.status, status);
      if (status === 'counterexample') assert.equal(report.input, 5000);
      const certificate = path.join(f.cwd, status + '.lean');
      await writeFile(certificate, report.lean_certificate);
      execFileSync('lean', [certificate], { cwd: f.cwd, env: f.env });
    }
  });
});
test('shell-installed health helper works in a standalone skill directory', async t => {
  const f = await fixture(t), destination = path.join(f.dir, 'shell-skills');
  const result = spawnSync('bash', [path.join(root, 'scripts/install.sh'), '--dir', destination], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  await verifyInstalledHealthHelper(destination, f);
});

for (const installer of ['npm', 'shell']) {
  test(`${installer} installs Codex guidance once and respects existing instructions`, async t => {
    const f = await fixture(t);
    const guidance = await readFile(path.join(root, 'docs/codex-review-routing.md'), 'utf8');
    function install(...args) {
      const result = installer === 'npm' ? f.run('install', ...args)
        : spawnSync('bash', [path.join(root, 'scripts/install.sh'), ...args], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    }
    const global = path.join(f.home, '.codex', 'AGENTS.md');
    const project = path.join(f.cwd, 'AGENTS.md');
    const missing = file => assert.rejects(readFile(file), { code: 'ENOENT' });
    install('codex', '--skills-only');
    await verifySkills(path.join(f.home, '.codex/skills'));
    install('codex', '--project', '--skills-only');
    install('codex', '--dir', path.join(f.dir, 'custom'));
    install('agents', '--project');
    await missing(global);
    await missing(project);
    await missing(path.join(f.dir, 'AGENTS.md'));

    assert.match(install('codex'), /Created .*AGENTS\.md/);
    assert.equal(await readFile(global, 'utf8'), guidance);
    await missing(project);
    await writeFile(global, 'my global instructions');
    install('codex');
    assert.equal(await readFile(global, 'utf8'), 'my global instructions');

    const override = path.join(f.cwd, 'AGENTS.override.md');
    await writeFile(override, 'override');
    install('codex', '--project');
    await missing(project);
    assert.equal(await readFile(override, 'utf8'), 'override');
    await rm(override);
    const absent = path.join(f.dir, 'missing-target');
    await symlink(absent, project);
    install('codex', '--project');
    await missing(absent);
    await rm(project);
    install('codex', '--project');
    assert.equal(await readFile(project, 'utf8'), guidance);
    await writeFile(project, '');
    install('codex', '--project');
    assert.equal(await readFile(project, 'utf8'), '');
  });
}
