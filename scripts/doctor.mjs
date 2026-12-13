import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').trim();
const pkg = JSON.parse(read('package.json'));
const kernel = read('docs/research/logic-lens-009/lean-toolchain').split(':v')[1];
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--require-lean')) throw new Error('Usage: npm run doctor [-- --require-lean]');
const strict = args.length === 1;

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
    command !== 'lean' || strict);
}

for (const entry of readdirSync(new URL('skills/', root), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const link = new URL('.agents/skills/' + entry.name, root);
  const target = new URL('skills/' + entry.name, root);
  let linked = false;
  try { linked = realpathSync(link) === realpathSync(target); } catch { /* report below */ }
  check('Codex', linked, fileURLToPath(link) + (linked ? '' : ' must link to ' + fileURLToPath(target)));
}
