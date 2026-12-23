import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { MODES } from './modes.mjs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').trim();
const pkg = JSON.parse(read('package.json'));
const kernel = read('docs/research/logic-lens-009/lean-toolchain').split(':v')[1];
const args = process.argv.slice(2);
const strict = args[0] === '--require-lean';
if (strict) args.shift();
if (args.length && (args.length !== 2 || args[0] !== '--plugin' || !args[1] || args[1].startsWith('-'))) {
  throw new Error('Usage: npm run doctor [-- [--require-lean] [--plugin <directory>]]');
}

// Codex may copy even .git into its cache while omitting every symlink.
// Never infer installation from missing links or the caller's working directory.
function inPluginCache() {
  const home = process.env.CODEX_HOME || join(homedir(), '.codex');
  try {
    const cache = realpathSync(join(home, 'plugins/cache'));
    const parts = relative(cache, fileURLToPath(root)).split(sep);
    return parts.length === 3 && parts[0] !== '..' && parts[1] === pkg.name;
  } catch { return false; }
}

const plugin = args[1] || (inPluginCache() && fileURLToPath(root));

function check(label, ok, detail, required = true) {
  console.log(ok ? 'OK' : required ? 'FAIL' : 'OPTIONAL', label, detail);
  if (!ok && required) process.exitCode = 1;
}

check('Node', Number(process.versions.node.split('.')[0]) >= Number(pkg.engines.node.slice(2)),
  process.version + ' (requires ' + pkg.engines.node + ', CI reference ' + read('.nvmrc') + ')');
for (const command of ['git', 'bash', 'tar', 'python3', 'lean']) {
  const result = spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 10000 });
  const version = result.stdout?.split('\n')[0] || 'unavailable';
  const python = /^Python 3\.(\d+)/.exec(version);
  const ok = result.status === 0 && (command !== 'lean' || version.includes('version ' + kernel + ','))
    && (command !== 'python3' || Number(python?.[1]) >= 11);
  check(command, ok, version + (command === 'lean' && !ok ? ' (use Lean ' + kernel + ' for kernel checks)' : ''),
    command === 'lean' ? strict : !plugin);
}

function checkPlugin(directory) {
  const load = path => readFileSync(join(directory, path), 'utf8').trim();
  const manifest = '.codex-plugin/plugin.json';
  try {
    const data = JSON.parse(load(manifest));
    check('Codex plugin', data.name === pkg.name && data.skills === './skills/' &&
      typeof data.version === 'string' && data.version.length > 0 &&
      data.version === JSON.parse(load('package.json')).version, manifest + ' (' + data.version + ')');
  } catch (error) {
    check('Codex plugin', false, manifest + ' ' + error.message);
  }

  const files = ['_shared/common.md', '_shared/reading-plan.md', '_shared/behavior-checks.md',
    '_shared/decay-risks.md', '_shared/test-decay-risks.md', 'brooks-health/score-ledger.md',
    '_shared/runtime.md', '_shared/checks.mjs',
    'brooks-test/scripts/check-witness.mjs', 'brooks-verify/scripts/run.mjs',
    'brooks-health/scripts/score-dashboard.mjs', 'brooks-health/scripts/deliver-dashboard.mjs'];
  for (const { directory, guides } of Object.values(MODES)) {
    for (const file of ['SKILL.md', ...guides]) files.push(directory + '/' + file);
  }
  for (const file of files) {
    const path = 'skills/' + file;
    try {
      const content = load(path);
      const entry = file.endsWith('/SKILL.md');
      const valid = entry ? /^---\r?\nname: ([^\r\n]+)/.exec(content)?.[1] === file.split('/')[0] : !!content;
      if (entry || !valid) check('Codex file', valid, path);
    } catch (error) {
      check('Codex file', false, path + ' ' + error.message);
    }
  }
}

if (plugin) {
  checkPlugin(plugin);
} else {
  for (const entry of readdirSync(new URL('skills/', root), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const link = new URL('.agents/skills/' + entry.name, root);
    const target = new URL('skills/' + entry.name, root);
    let linked = false;
    try { linked = realpathSync(link) === realpathSync(target); } catch { /* report below */ }
    check('Codex', linked, fileURLToPath(link) + (linked ? '' : ' must link to ' + fileURLToPath(target)));
  }
}
