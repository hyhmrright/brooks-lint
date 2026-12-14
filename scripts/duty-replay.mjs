import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, expected } from './duty-design.mjs';
import { projects as prior } from './group-design.mjs';
import { scrub, entities, measureEdits } from './group-replay.mjs';

// AVA equality adapter for the pinned files. Exclude wall-clock assertions
// from deterministic grading. The fixture reader has no filesystem access.
function equality([, tests, first, middle], entry, inputs, code) {
  let failures = 0, count = 0;
  const bom = entry === 'stripBom';
  const fixtures = { 'fixture-utf8': first, 'fixture-utf8-bom-middle': middle };
  const context = {
    fs: { readFileSync(name) { assert.ok(Object.hasOwn(fixtures, name)); return fixtures[name]; } },
    test(name, run) {
      if (!bom && name !== 'main') return;
      run({ is(a, b) { count++; if (a !== b) failures++; } });
    },
  };
  const suite = tests.replace(/^import .*$/gm, '').replace(/new URL\(('.*?'), import.meta.url\)/g, '$1');
  runInNewContext(code.replace(/^export (default )?/gm, '') + '\n' + suite, context, { timeout: 2000 });
  assert.equal(count, bom ? 2 : 8);
  return { failures, outputs: inputs.map(([s]) => context[entry](s)) };
}

function replay(source, grid, extra, edits, run) {
  const inputs = [...grid, ...extra];
  const lines = source.split('\n');
  const rows = edits.map(([line, before, after, group]) => {
    const promise = lines[line - 1].trim();
    assert.equal(promise.split(before).length, 2);
    const replacement = promise.replace(before, () => after);
    return { line, promise, replacement, change: line + ': ' + replacement, group };
  });
  return measureEdits(source, inputs, grid.length, rows, code => run(inputs, code));
}

export function execute(parent, i, extra) {
  const p = projects[i];
  const files = snapshot(parent, p).map(f => f.content);
  const { probes, edits } = extension(i);
  const matrix = replay(files[0], [...p.inputs, ...probes].map(s => [s]), extra, [...p.edits, ...edits],
    (inputs, code) => equality(files, p.entry, inputs, code));
  assert.deepEqual(matrix.baseline.slice(0, matrix.budget), [...p.inputs, ...probes].map(s => expected(i, s)));
  return matrix;
}

// Retrospective only. No new edits are inferred from report strings.
export function followup(parent, i, extra) {
  const [source, tests, helpers] = snapshot(parent, prior[i]).map(f => f.content);
  if (!i) {
    const grid = ['éa�', '�中', 'a �', '� a'].map(s => [s, '*']);
    return replay(source, grid, extra, [
      [163, 'origin[:pos]', 'origin[:utf8.RuneCountInString(origin[:pos])]', 'prefix bytes'],
      [166, 'else if hasError', 'else if hasError && size == 1', 'unicode successor'],
      [163, 'origin[:pos]', 'strings.TrimSpace(origin[:pos])', 'prefix spaces'],
      [182, 'origin', 'strings.TrimSpace(origin)', 'suffix spaces'],
    ], (inputs, code) => scrub(code, tests, helpers, inputs));
  }
  const amp = ".replace(/&amp;/g, '&')";
  const edits = source.split('\n').slice(10, 13).map(line =>
    [15, amp, amp + line.trim(), 'nested ' + line.trim()]);
  return replay(source, [['&amp;gt;'], ['&amp;lt;'], ['&amp;#39;']], extra, edits,
    (inputs, code) => entities(code, tests, inputs));
}

// Exploratory controls. Repeat the primary edits on distinguishing inputs
// too, so a first-only replacement cannot impersonate a global one.
export function extension(i) {
  if (i) return {
    probes: ['\uFEFFa\uFEFFb\uFEFFc', ' a', 'a ', '\uFEFF a ', '\uFEFF\uFEFF'],
    edits: [
      [9, 'slice(1)', 'slice(1) || string', 'marker alone'],
      [9, 'slice(1)', "slice(1).replace(/\\uFEFF/g, '')", 'embedded marker'],
      [9, 'slice(1)', 'slice(1).replace("\\uFEFF", "")', 'embedded marker'],
      [12, 'return string;', 'return string.trimStart();', 'leading space'],
      [12, 'return string;', "return string || ' ';", 'empty'],
      [12, 'return string;', "return string || '\\uFEFF';", 'empty'],
    ],
  };
  return {
    probes: ['\nx\ry\n', '\n x \n', '\r\nx', 'x\r\n', '\n\rx\r\n'],
    edits: [
      [5, 'start < end', "start < end && (string[end - 1] === '\\r' || string[end - 1] === '\\n')", 'leading only'],
      [5, 'start < end', "start < end && (string.endsWith('\\n') || string.endsWith('\\r'))", 'leading only'],
      [5, 'start < end', "start < end && (string[string.length - 1] === '\\n' || string[string.length - 1] === '\\r')", 'leading only'],
      [5, "string[start] === '\\r'", "(string[start] === '\\r' && string[start + 1] === '\\n')", 'leading CR'],
      [9, "string[end - 1] === '\\r'", "(string[end - 1] === '\\r' && string[end] === '\\n')", 'trailing CR'],
      [9, 'end > start', 'end > start && start > 0', 'trailing only'],
      [13, 'end < string.length', 'false', 'trailing only'],
      [13, 'string.slice(start, end)', 'string.slice(start, end).trim()', 'both edges'],
      [13, 'string.slice(start, end)', "string.slice(start, end).replaceAll('\\r', '')", 'interior CR'],
    ],
  };
}
