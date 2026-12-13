// Opt-in execution on reviewed snapshots. Model responses are never inputs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { ruby, go } from './probe-transfer.mjs';
import { transfer } from './stable-panel.mjs';
import { projects } from './cross-language.mjs';
import { change, extract, followup } from './source-decisions.mjs';

// The pinned suite has only synchronous describe/it blocks and Node assertions.
const js = `
const tests = [], failures = [];
global.describe = (_, body) => body();
global.it = (name, body) => {
  tests.push(name);
  try { if (body() !== undefined) throw new Error('Unsupported test result'); }
  catch (error) {
    if (error.code !== 'ERR_ASSERTION' || !error.stack.includes('test/byte-format.js:')) throw error;
    failures.push(name);
  }
};
require('./test/byte-format.js');
const output = require('./index.js').format(...JSON.parse(process.argv[1]));
console.log(JSON.stringify({ tests, failures, output }));
`;

const python = `
import doctest, json, sys
sys.path.insert(0, '.')
from stdnum import ean
from stdnum.exceptions import ValidationError
tests, failures = [], []
class Runner(doctest.DocTestRunner):
    def report_start(self, out, test, example):
        tests.append(example.source.strip())
    def report_failure(self, out, test, example, got):
        failures.append(example.source.strip())
    def report_unexpected_exception(self, out, test, example, exc):
        if not issubclass(exc[0], ValidationError):
            raise exc[1]
        failures.append(example.source.strip())
runner = Runner()
runner.run(doctest.DocTestParser().get_doctest(ean.__doc__, vars(ean), 'ean', 'ean.py', 0))
assert runner.tries == len(tests) and runner.failures == len(failures)
try:
    output = ean.validate(*json.loads(sys.argv[1]))
except ValidationError as e:
    output = type(e).__name__
print(json.dumps(dict(tests=tests, failures=failures, output=output)))
`;

function observe(files, args, cache) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-cross-'));
  try {
    for (const file of files) {
      const path = join(cwd, file.path);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file.content);
    }
    if (files[0].path === 'lib/abbrev.rb') return ruby(cwd, args[0]);
    if (files[0].path === 'lru/lru.go') return go(cwd, args[0], cache);
    const isJS = files[0].path === 'index.js';
    const command = isJS ? [process.execPath, '-e', js] : ['python3', '-I', '-B', '-c', python];
    const [program, ...params] = command;
    const raw = execFileSync(program, [...params, JSON.stringify(args)], {
      cwd, encoding: 'utf8', timeout: 15000, env: { PATH: process.env.PATH, HOME: cwd },
    });
    const result = JSON.parse(raw);
    assert.equal(result.tests.length, isJS ? 14 : 3);
    assert.equal(new Set(result.tests).size, result.tests.length);
    assert.equal(typeof result.output, 'string');
    return result;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

export function measure(parent, supplemental = false, panel = projects) {
  const cache = mkdtempSync(join(tmpdir(), 'brooks-cache-'));
  try {
    return collectMeasurements(parent, supplemental, panel, cache);
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
}

function collectMeasurements(parent, supplemental, panel, cache) {
  return panel.map(project => {
    const files = snapshot(parent, project);
    const [source, ...rest] = files;
    const decisions = (supplemental ? followup : extract)(source.path, source.content);
    return decisions.map(decision => {
      const before = observe(files, decision.args, cache);
      assert.deepEqual(before.failures, []);
      const content = change(source.content, decision);
      const after = observe([{ ...source, content }, ...rest], decision.args, cache);
      assert.deepEqual(after.tests, before.tests);
      assert.notEqual(after.output, before.output);
      return { ...decision, source: project.commit, testHash: digest(JSON.stringify([project.files, before.tests])),
        mutationHash: digest(content), baselinePassed: true, baseline: before.output, changed: after.output,
        ...(after.failures.length ? { outcome: 'covered', assertion: after.failures.join(' | ') } : { outcome: 'escape' }) };
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(process.argv.length === 4 && ['--execute', '--followup', '--transfer'].includes(process.argv[2]));
  console.log(JSON.stringify(measure(process.argv[3], process.argv[2] === '--followup', process.argv[2] === '--transfer' ? transfer : projects), null, 2));
}
