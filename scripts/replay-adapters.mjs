// Trusted, reviewed substitutions only. No report text is evaluated as source.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { snapshot } from './test-upstream-blind.mjs';

// One deciding assertion per policy, frozen independently of the reports.
const python = [
  ['case', 'input_string.lower()', 'input_string', ['TRUE'], true],
  ['token', ", 'y')", ')', ['y'], true],
  ['spaces', 'input_string.lower()', 'input_string.strip().lower()', [' true '], false],
  ['prefix', " in ('true', '1', 'yes', 'y')", ".startswith(('true', '1', 'yes', 'y'))", ['true!'], false],
  ['extra', ", 'y')", ", 'y', 'on')", ['on'], false],
  ['substring', "in ('true', '1', 'yes', 'y')", "in 'true1yesy' and bool(input_string)", ['tr'], false],
];
const typescript = [
  ['fallback', '0 : defaultValue', '1 : defaultValue', [null], 0],
  ['null-default', 'defaultValue === undefined', 'defaultValue == null', ['x', null], null],
  ['null-input', 'return def', 'return 0', [null, 9], 9],
  ['bad-input', '? def : result', '? (def === null ? null : 0) : result', ['x', 9], 9],
  ['decimal', 'parseInt(value)', 'parseFloat(value)', ['1.2'], 1],
  ['radix', 'parseInt(value)', 'parseInt(value, 10)', ['0x10'], 16],
  ['suffix', 'parseInt(value)', 'Number(value)', ['12px'], 12],
  ['valid-default', '? def : result', '? def : (defaultValue ?? result)', ['12', 3], 12],
];
export const policies = [python, typescript];

// Follow-up challenge. Keep these outcomes separate from the original panel.
// Same policy IDs, alternate triggers. No new votes for a second variant.
export const challenge = [
  [...python.slice(0, 2),
    ['spaces', 'input_string.lower()', 'input_string.rstrip().lower()', ['yes '], false],
    ['prefix', " in ('true', '1', 'yes', 'y')", ".startswith(('1', 'yes', 'y')) or input_string.lower() == 'true'", ['1!'], false],
    ['extra', ", 'y')", ", 'y', 'ok')", ['ok'], false],
    ['substring', "in ('true', '1', 'yes', 'y')", "in ('true', '1', 'yes', 'y', 'es')", ['es'], false]],
  [...typescript.slice(0, 2),
    ['null-input', 'return def', 'return def === null ? 0 : def', [null, null], null],
    ['bad-input', '? def : result', '? (def < 0 ? 0 : def) : result', ['x', -1], -1],
    ['decimal', 'parseInt(value)', 'Math.floor(parseFloat(value))', ['-1.5'], -1],
    ['radix', 'parseInt(value)', "parseInt(value, String(value).startsWith('0X') ? 10 : undefined)", ['0X10'], 16],
    ['suffix', 'parseInt(value)', "parseInt(String(value).endsWith('!') ? '0' : value)", ['12!'], 12],
    ['valid-default', '? def : result', '? def : (defaultValue === null ? null : result)', ['12', null], 12]],
];

// Examples raised during discovery. Never add these to either comparison.
export const followUp = [
  [
    ['mixed-case', 'input_string.lower()', '(input_string.lower() if input_string.isupper() or input_string.istitle() else input_string)', ['tRue'], true],
    ['boolean-type', "input_string.lower() in ('true', '1', 'yes', 'y')", "int(input_string.lower() in ('true', '1', 'yes', 'y'))", ['y'], true],
  ],
  [
    ['sign', 'parseInt(value)', 'Math.abs(parseInt(value))', ['-1'], -1],
    ['round', 'parseInt(value)', 'Math.round(parseFloat(value))', ['1.5'], 1],
  ],
];

const pyRunner = `
import io,json,sys,unittest
from string_utils import booleanize
suite = unittest.defaultTestLoader.discover('tests')
result = unittest.TextTestRunner(stream=io.StringIO()).run(suite)
if result.errors or result.testsRun != 4: raise RuntimeError(result.errors)
print(json.dumps([len(result.failures),[booleanize(*args) for args in json.load(sys.stdin)]]))
`;

const jsRunner = `
const assert = require('node:assert/strict');
const _ = require('./number.js');
let count = 0, failed = 0;
function describe(name, body) { if (name === 'number module' || name === 'toInt function') body(); }
function test(name, body) {
  count++;
  try { body(); } catch (e) { if (!(e instanceof assert.AssertionError)) throw e; failed++; }
}
`;

function execute(cwd, files, index, inputs) {
  const opts = { cwd, input: JSON.stringify(inputs), encoding: 'utf8', timeout: 30000, stdio: 'pipe' };
  if (!index) return JSON.parse(execFileSync('python3', ['-B', '-c', pyRunner], opts));
  // The pinned tests use only strictEqual. Preserve their bodies and run the
  // five scoped cases synchronously with the same primitive equality checks.
  const tests = files[1].content.split('\n').slice(2).join('\n');
  const driver = jsRunner + tests + `
if (count !== 5) throw Error('scope drift');
const values = JSON.parse(require('node:fs').readFileSync(0, 'utf8')).map(args => _.toInt(...args));
if (!values.every(v => v === null || typeof v === 'number')) throw Error('unsupported result');
console.log(JSON.stringify([failed, values.map(v => v === null || (Number.isFinite(v) && !Object.is(v, -0)) ? v : { special: Object.is(v, -0) ? '-0' : String(v) })]));
`;
  const ts = createRequire(import.meta.url).resolve(process.env.BROOKS_TEST_TYPESCRIPT || 'typescript');
  const compile = `const ts = require(process.argv[1]), fs = require('node:fs');
    const emit = src => ts.transpileModule(src, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
    fs.writeFileSync('number.js', emit(fs.readFileSync('src/number.ts','utf8')));
    fs.writeFileSync('driver.js', emit(fs.readFileSync('driver.ts','utf8')));`;
  writeFileSync(join(cwd, 'driver.ts'), driver);
  execFileSync(process.execPath, ['-e', compile, ts], opts);
  return JSON.parse(execFileSync(process.execPath, ['driver.js'], opts));
}

export function observe(parent, project, index, inputs, plan = policies[index]) {
  const files = snapshot(parent, project);
  const source = files[0].content.split('\n');
  const offset = project.rows[0].line - 1;
  const body = source.slice(offset).join('\n');
  const prefix = source.slice(0, offset).join('\n') + '\n';
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-replay-'));
  try {
    for (const { path, content } of files) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), content);
    }
    const [failed, baseline] = execute(cwd, files, index, inputs);
    assert.equal(failed, 0);
    const rows = plan.map(([id, before, after]) => {
      assert.equal(body.split(before).length, 2, id);
      writeFileSync(join(cwd, files[0].path), prefix + body.replace(before, after));
      const [failures, outputs] = execute(cwd, files, index, inputs);
      return { id, failures, outputs };
    });
    return { planHash: hash(JSON.stringify(plan)), inputs, baseline, rows };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
