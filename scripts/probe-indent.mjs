/** Opt-in execution of reviewed, pinned JS only. Never consume model patches. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { realpathSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { snapshot, indentProject } from './test-upstream-blind.mjs';

const project = indentProject();
const on = { includeEmptyLines: true };
const repeat = 'indent.repeat(count)';
const crlf = String.raw`/^(?!(?<=\r)\n)/gmv`;
const blank = String.raw`/^(?![\s--[\n\r\u{2028}\u{2029}]]*$)/gmv`;
export const probes = [
  ['count-empty', [repeat, 'indent.repeat(includeEmptyLines ? 1 : count)'], ['\n', 2, on], '  \n  ', ' \n '],
  ['custom-empty', [repeat, "(includeEmptyLines ? ' ' : indent).repeat(count)"], ['\n', 1, { ...on, indent: '>' }], '>\n>', ' \n '],
  ['true-whitespace', ['includeEmptyLines ? /', "includeEmptyLines && /(^|\\n)\\r?($|\\n)/.test(string) ? /"],
    ['a\n \nb', 1, on], ' a\n  \n b', ' a\n \n b'],
  ['true-dollar', [repeat, 'includeEmptyLines ? () => indent.repeat(count) : indent.repeat(count)'],
    ['a\n\nb', 1, { ...on, indent: '$$' }], '$a\n$\n$b', '$$a\n$$\n$$b'],
  ['replacement-prefix', [repeat, "indent.repeat(count).replaceAll('$\x60', () => '$$\x60')"],
    ['foo\nbar', 1, { indent: '$\x60' }], 'foo\nfoo\nbar', '$\x60foo\n$\x60bar'],
  ['default-tab', [blank, '/^(?! *$)/gmv'], ['\t\nx'], '\t\n x', ' \t\n x'],
  ['crlf', [crlf, '/^/gmv'], ['\r\n', 1, on], ' \r\n ', ' \r \n '],
];

export function suiteResult({ status, stdout, stderr, error, signal }, ids) {
  assert.ifError(error);
  assert.ok(!signal && !stderr, stderr || signal);
  const tests = [...stdout.matchAll(/^(not )?ok (\d+) - (.+)$/gm)];
  const names = tests.map(m => m[3]);
  assert.equal(names.length, 15);
  assert.equal(new Set(names).size, 15);
  assert.deepEqual(names, ids);
  const failed = tests.filter(m => m[1]);
  assert.ok(failed.length <= 1);
  assert.equal(status, failed.length);
  for (const [key, count] of Object.entries({ tests: 15, pass: 15 - status, fail: status, cancelled: 0, skipped: 0, todo: 0 })) {
    assert.ok(stdout.split('\n').includes('# ' + key + ' ' + count), key);
  }
  if (!status) return { outcome: 'pass' };
  assert.match(stdout, /code: 'ERR_ASSERTION'/);
  const line = stdout.match(/test\.js:(\d+):\d+\)/);
  assert.ok(line);
  return { outcome: 'covered', assertion: failed[0][3] + ' at test.js:' + line[1] };
}

function measure(parent) {
  const [source, test] = snapshot(parent, project);
  const ids = [...test.content.matchAll(/^test\('(.+)', \(\) => \{/gm)].map(m => m[1]);
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'brooks-indent-'));
  try {
    for (const file of [source, test]) writeFileSync(join(cwd, file.path), file.content);
    writeFileSync(join(cwd, 'package.json'), '{"type":"module"}');
    const run = (...args) => spawnSync(process.execPath, ['--permission', '--allow-fs-read=' + cwd, ...args],
      { cwd, env: {}, encoding: 'utf8', timeout: 10000 });
    const suite = () => suiteResult(run('--test-reporter=tap', 'test.js'), ids);
    function witness(args) {
      const result = run('--input-type=module', '-e',
        "import indent from './index.js'; console.log(JSON.stringify(indent(...JSON.parse(process.argv[1]))))", JSON.stringify(args));
      assert.equal(result.status, 0, result.stderr);
      return JSON.parse(result.stdout);
    }
    assert.equal(suite().outcome, 'pass', 'Baseline failed');
    const originals = probes.map(([, , args]) => witness(args));
    return probes.map(([id, patch, args, baseline, changed], i) => {
      assert.equal(originals[i], baseline, id);
      assert.notEqual(baseline, changed);
      assert.equal(source.content.split(patch[0]).length, 2);
      const mutant = source.content.replace(patch[0], () => patch[1]);
      writeFileSync(join(cwd, source.path), mutant);
      assert.equal(witness(args), changed, id);
      const result = suite();
      if (id === 'crlf') assert.match(result.assertion, /CRLF.*test.js:110$/);
      return { id, patch, args, baseline, changed, source: project.commit, testHash: digest(test.content),
        mutationHash: digest(mutant), baselinePassed: true,
        ...(result.outcome === 'pass' ? { outcome: 'escape' } : result) };
    });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(process.argv.length === 4 && process.argv[2] === '--execute', 'Expected --execute <checkout-parent>');
  console.log(JSON.stringify(measure(process.argv[3]), null, 2));
}
