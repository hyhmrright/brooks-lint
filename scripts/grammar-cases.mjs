import assert from 'node:assert/strict';
import { snapshot } from './test-upstream-blind.mjs';

const moduleURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');

// Reviewed templates only. Reports may supply JSON arguments, never source.
export const fixed = [
  [[0, Math.sqrt(50), 1], [0, Math.sqrt(10), 1], [0, Math.sqrt(2), 1], [1, 9, 0.5],
    [1, 9, 1], [0.1, 0.9, 1], [0.9, 0.1, 1], [9, 1, 4], [2, 18, 0.5], [0, 10, 5], [0, 0.1, 0.5], [0.1, 0.2, 0.5], [1, 2, 0.5]],
  [[-1, { min: 0, minimum: 3 }], [1, { max: 0, maximum: -3 }], [2, { min: 3, max: 1 }],
    [1, { min: 1, max: 1 }], [1, {}], [-1, { min: 0 }], [1, { max: 0 }]],
];

export const edits = [
  [
    ...['e10', 'e5', 'e2'].map(e => [9, e, '>= ' + e, '> ' + e]),
    ...[15, 16, 22, 23].map(line => [line, 'endpoint ' + line, [16, 23].includes(line) ? '> stop' : '< start',
      [16, 23].includes(line) ? '>= stop' : '<= start']),
    [25, 'retry', 'i2 < i1', 'false'],
    [25, 'retry', '0.5 <= count', '0.5 < count'],
    [25, 'retry', 'count < 2', 'count < 1'],
    [25, 'retry', 'count * 2', 'count * 3'],
    [54, 'direction', '-1', '1'],
    [54, 'reciprocal', '1 / -inc', '-inc'],
    [6, 'count', 'Math.max(0, count)', 'count'],
  ],
  [
    [3, 'zero min', '??=', '||='],
    [4, 'zero max', '??=', '||='],
    [6, 'inverted', 'min > max', 'false'],
    [6, 'equal', 'min > max', 'min >= max'],
    [10, 'lower', 'number < min', 'false'],
    [14, 'upper', 'number > max', 'false'],
    [18, 'identity', 'number', '0'],
  ],
];

// Exploratory only. Generate symmetric cases even when just one side
// appeared in a report. These never enter the primary denominator.
const challenges = [
  [
    ...['start, stop', 'stop, start'].flatMap(pair => {
      const [low, high] = pair.split(', ');
      const call = 'tickIncrement(' + pair + ', count)';
      return [
        ...['ceil', 'floor'].map(op => [53, 'fractional ' + low, call,
          'tickIncrement(' + pair + ', Math.' + op + '(count))']),
        [53, 'fractional ' + low, call, 'tickIncrement(' + pair + ', count > 0 && count < 1 ? 1 : count)'],
        [53, 'positive lower ' + low, call, 'tickIncrement(' + low + ' > 0 ? 0 : ' + pair + ', count)'],
        [53, 'origin ' + low, call, 'tickIncrement(0, ' + high + ' - ' + low + ', count)'],
      ];
    }),
    [6, 'fractional count', 'Math.max(0, count)', 'Math.max(0, Math.floor(count))'],
    ...[15, 16, 22, 23].map(line => {
      const lower = [15, 22].includes(line);
      return [line, 'endpoint ' + line, lower ? '++i1' : '--i2', lower ? 'i1' : 'i2'];
    }),
  ],
  ['min', 'max'].flatMap((bound, i) => {
    const condition = 'number ' + (i ? '>' : '<') + ' ' + bound;
    return [
      [10 + i * 4, 'zero ' + bound, condition, bound + ' && ' + condition],
      [11 + i * 4, 'zero ' + bound, 'return ' + bound, 'return ' + bound + ' || number'],
    ];
  }),
];

// Additional templates calibrated on the first contract-aware run only.
const contractChallenges = [
  ...['min', 'max'].flatMap((bound, i) => {
    const condition = 'number ' + (i ? '>' : '<') + ' ' + bound;
    const legacy = bound + 'imum';
    return [
      [3 + i, 'legacy zero ' + bound, legacy, legacy + ' || undefined'],
      [10 + i * 4, 'zero ' + bound, condition, condition + ' && ' + bound + ' !== 0'],
      [10 + i * 4, 'negative input ' + bound, condition, 'number >= 0 && ' + condition],
      [11 + i * 4, 'negative ' + bound, bound, bound + ' < 0 ? -' + bound + ' : ' + bound],
    ];
  }),
  [18, 'negative identity', 'number', 'number < 0 ? -number : number'],
];

// Both pinned suites are synchronous. Preserve strict assertions, including
// AVA's expected failure. Unexpected exceptions invalidate the experiment.
async function measure(index, source, tests, inputs) {
  const url = moduleURL(source);
  const mod = await import(url);
  const target = index ? mod.default : mod.tickStep;
  const suite = tests.replace(index ? "'./index.js'" : '"d3-array"', JSON.stringify(url))
    .replace(index ? "import test from 'ava';" : 'import {it} from "vitest";',
      'export default function run(test) { const it = test;');
  const lines = suite.split('\n');
  const imports = lines.filter(l => l.startsWith('import '));
  const body = lines.filter(l => !l.startsWith('import '));
  const { default: run } = await import(moduleURL([...imports, ...body, '}'].join('\n')));
  let failures = 0, count = 0, expected = 0;
  function check(fn, failing) {
    count++;
    let failed = false;
    let result;
    try { result = fn({ is: assert.strictEqual }); }
    catch (error) {
      if (!(error instanceof assert.AssertionError || error instanceof RangeError)) throw error;
      failed = true;
    }
    assert.equal(result, undefined);
    if (failed !== failing) failures++;
  }
  function test(name, fn) { check(fn, false); }
  test.failing = (name, fn) => { expected++; check(fn, true); };
  run(test);
  assert.equal(expected, index);
  assert.equal(count, tests.match(/^(?:test(?:\.failing)?|it)\(/gm).length);
  const outputs = inputs.map(args => {
    try {
      const n = target(...args);
      return Number.isFinite(n) ? n : String(n);
    } catch (error) {
      if (error instanceof RangeError && index) return 'RangeError';
      throw error;
    }
  });
  return { failures, outputs };
}

export async function observe(parent, project, index, inputs) {
  const [{ content: source }, { content: tests }] = snapshot(parent, project);
  const { failures, outputs: baseline } = await measure(index, source, tests, inputs);
  assert.equal(failures, 0);
  const rows = [];
  const extra = project.files['index.d.ts'] ? contractChallenges : [];
  for (const [line, group, before, after] of [...edits[index], ...challenges[index], ...extra]) {
    const lines = source.split('\n');
    assert.equal(lines[line - 1].split(before).length, 2);
    lines[line - 1] = lines[line - 1].replace(before, after);
    const { failures, outputs } = await measure(index, lines.join('\n'), tests, inputs);
    const delta = {};
    outputs.forEach((y, k) => { if (y !== baseline[k]) delta[k] = y; });
    rows.push({ line, group, challenge: rows.length >= edits[index].length, change: line + ': ' + before + ' -> ' + after, replacement: lines[line - 1].trim(), failures, delta });
  }
  return { inputs, baseline, rows };
}
