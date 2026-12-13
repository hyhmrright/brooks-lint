// All executable inputs come from reviewed Git objects and local operators.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

function execute(cwd, program, args, extra = {}) {
  const result = spawnSync(program, args, { cwd, encoding: 'utf8', timeout: 120000,
    env: { PATH: process.env.PATH, HOME: cwd, ...extra } });
  assert.ifError(result.error);
  assert.ok([0, 1].includes(result.status) && !result.signal);
  const stderr = result.stderr.replace(/^Ignoring .* because its extensions are not built\..*$/gm, '').trim();
  assert.equal(stderr, '');
  return result;
}

export function ruby(cwd, expression) {
  const suite = execute(cwd, 'ruby', ['-Ilib', 'test/test_abbrev.rb', '--verbose']);
  const tests = [...suite.stdout.matchAll(/^  (test_\w+):/gm)].map(m => m[1]);
  assert.deepEqual(tests, ['test_abbrev', 'test_abbrev_lf']);
  const failures = [...suite.stdout.matchAll(/^Failure: (test_\w+)\(TestAbbrev\)\n.*test_abbrev.rb:(\d+):/gm)]
    .map(m => m[1] + ' at test_abbrev.rb:' + m[2]);
  const summary = suite.stdout.match(/^2 tests, (\d+) assertions, (\d+) failures, 0 errors, 0 pendings, 0 omissions, 0 notifications$/m);
  assert.ok(summary && Number(summary[2]) === failures.length, suite.stdout);
  assert.equal(suite.status, Number(failures.length > 0));
  if (!failures.length) assert.equal(Number(summary[1]), 6);
  const witness = execute(cwd, 'ruby', ['-Ilib', '-rabbrev', '-e', 'print(' + expression + ')']);
  assert.equal(witness.status, 0);
  return { tests, failures, output: witness.stdout };
}

export function go(cwd, expression, cache) {
  const dir = join(cwd, 'lru');
  writeFileSync(join(dir, 'probe_test.go'), `package lru
import ("testing"; "fmt")
func TestWitness(t *testing.T) { fmt.Println("VALUE", ${expression}) }`);
  const run = execute(dir, 'go', ['test', '-json', '-count=1', 'lru.go', 'lru_test.go', 'probe_test.go'],
    { GOCACHE: cache, GOPROXY: 'off', GOWORK: 'off', GOENV: 'off', GOTOOLCHAIN: 'local', CGO_ENABLED: '0', GOTELEMETRY: 'off' });
  const events = run.stdout.trim().split('\n').map(line => JSON.parse(line));
  const ends = events.filter(e => ['pass', 'fail', 'skip'].includes(e.Action));
  const tests = ['TestGet', 'TestRemove', 'TestEvict'];
  assert.deepEqual(ends.map(e => e.Test), [...tests, 'TestWitness', undefined]);
  assert.doesNotMatch(run.stdout, /panic:|fatal error:/);
  const failures = [];
  for (const e of ends.slice(0, tests.length)) {
    if (e.Action === 'pass') continue;
    assert.equal(e.Action, 'fail');
    const location = events.find(x => x.Test === e.Test && /lru_test.go:\d+:/.test(x.Output))?.Output;
    assert.ok(location);
    failures.push(e.Test + ' at ' + location.trim());
  }
  assert.equal(ends.at(-2).Action, 'pass');
  assert.equal(ends.at(-1).Action, failures.length ? 'fail' : 'pass');
  assert.equal(run.status, Number(failures.length > 0));
  const values = events.filter(e => e.Test === 'TestWitness' && e.Output?.startsWith('VALUE '));
  assert.equal(values.length, 1);
  return { tests, failures, output: values[0].Output.slice(6, -1) };
}
