// Limit discovery to maintained suites. Frozen research and local checkouts
// contain executable examples that must never run as part of npm test.
import { requireComplete } from './test-completeness.mjs';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
function files(dir, suffix) {
  const entries = readdirSync(new URL('../' + dir + '/', import.meta.url), { withFileTypes: true });
  const matches = entries.filter(e => e.isFile() && e.name.endsWith(suffix))
    .map(e => dir + '/' + e.name).sort();
  if (!matches.length) throw new Error('No ' + suffix + ' tests found in ' + dir);
  return matches;
}

function run(program, ...args) {
  const strict = process.env.BROOKS_REQUIRE_ALL_TESTS === '1';
  const runner = program === 'python3' ? 'python' : args[0] === '--test' ? 'node' : null;
  const inspect = strict && runner;
  if (inspect && runner === 'node') args.splice(1, 0, '--test-reporter=tap');
  const result = spawnSync(program, args, {
    cwd, stdio: inspect ? 'pipe' : 'inherit', encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
  });
  if (inspect) {
    process.stdout.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
  }
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error('Failed:', program, ...args, result.signal ?? result.status);
    process.exit(result.status ?? 1);
  }
  if (inspect) requireComplete(runner, runner === 'node' ? result.stdout : result.stderr);
}

const standalone = 'scripts/validate-repo.test.mjs';
const node = files('scripts', '.test.mjs').filter(path => path !== standalone);
const python = files('scripts', '_test.py');
const offline = files('evals/skill-value', '.test.mjs');
run(process.execPath, standalone);
run(process.execPath, '--test', ...node, ...offline);
for (const file of python) run('python3', file);
