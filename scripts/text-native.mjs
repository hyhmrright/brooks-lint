// Optional independent check using locally installed AVA, Mocha and minimist.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { snapshot } from './test-upstream-blind.mjs';
import { projects } from './text-design.mjs';
import { panel } from './text-panel.mjs';

const [parent, dependencies] = process.argv.slice(2);
assert.ok(parent && dependencies, 'Supply the clone parent and a trusted node_modules directory');

function appendix(index, assertions) {
  const pairs = assertions.map(a => [a.args, a.expected]);
  const call = ['slash(...args)', '(args[0] === "dedent" ? dedent : stripIndent)(args[1])', 'normalize(...args)'][index];
  const test = index === 2 ? "it('generated assertions', () => {" : "test('generated assertions', t => {";
  const equal = index === 2 ? 'assert.strictEqual' : 't.is';
  return '\n' + test + '\nfor (const [args, expected] of ' + JSON.stringify(pairs) + ') {\n' +
    equal + '(' + call + ', expected);\n}\n});\n';
}

function verify(cwd, index, matrix, cover) {
  const [{ content: source }, { content: tests }] = snapshot(parent, projects[index]);
  const mocha = index === 2;
  const runner = join(cwd, 'node_modules', '.bin', mocha ? 'mocha' : 'ava');
  const args = mocha ? ['test.js', '--reporter', 'tap'] : ['test.js', '--tap'];
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ type: mocha ? 'commonjs' : 'module' }));
  const extra = appendix(index, cover.assertions);
  for (const row of [null, ...matrix.rows]) {
    const lines = source.split('\n');
    if (row) lines[row.line - 1] = row.replacement;
    writeFileSync(join(cwd, 'index.js'), lines.join('\n'));
    for (const added of [false, true]) {
      if (added && row?.failures) continue;
      writeFileSync(join(cwd, 'test.js'), tests + (added ? extra : ''));
      const run = spawnSync(runner, args, { cwd, encoding: 'utf8', timeout: 30000 });
      if (run.error) throw run.error;
      const failures = run.stdout.match(/^not ok .*/gm) ?? [];
      const expected = Boolean(row && (row.failures || (added && !cover.missing.includes(row.change))));
      const context = (row?.change ?? 'baseline') + '\n' + run.stdout + run.stderr;
      assert.equal(failures.length > 0, expected, context);
      assert.equal(run.status, mocha ? failures.length : Number(expected), context);
      assert.ok(run.stdout.includes('1..' + ((mocha ? 34 : 2) + Number(added))), context);
      if (added && expected) assert.match(failures[0], /generated assertions/);
    }
  }
}

for (const followup of [false, true]) {
  const { matrices, results } = panel({ followup });
  for (const [index, matrix] of matrices.entries()) {
    const cwd = mkdtempSync(join(tmpdir(), 'brooks-text-'));
    try {
      symlinkSync(resolve(dependencies), join(cwd, 'node_modules'), 'junction');
      verify(cwd, index, matrix, results[index].cover);
      console.log(projects[index].repo, matrix.rows.length, 'edits verified');
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}
