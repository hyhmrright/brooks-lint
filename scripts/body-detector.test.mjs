import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyDetector } from './body-detector.mjs';

const primary = [7, 'x', 'y', [0, 1], false, true];
const extra = [0, -1, false, true];
const line = 'Symptom: path `' + JSON.stringify(primary) + '` Also=' + JSON.stringify(extra);
const report = '## Findings\n' + line + '\n## Summary\n';
const check = text => bodyDetector(text, primary, extra, [...extra]);

test('bind one supplemental result to its exact primary tuple', () => {
  assert.equal(check(report.replaceAll('\n', '\r\n')), 'verified');
  assert.equal(check(report.replace('-1', '-2')), 'contradicted');
  assert.equal(check(report.replace('Also=', 'More=')), 'missing');
  for (const text of [report.replace('Symptom:', 'Remedy:'), report.replace('"x"', '"z"'),
    report.replace('-1', 'null'), report.replace('-1', '?'), report + line,
    report.replace('## Summary', '## Findings'), line + '\n## Findings\n## Summary'])
    assert.equal(check(text), 'invalid');
});

test('refuse duplicate inputs, masked results and inconsistent references', () => {
  for (const v of [[0, 1, false, true], [0, -1, true, true], [0, Infinity, true, false]])
    assert.throws(() => bodyDetector(report, primary, v, v));
  assert.throws(() => bodyDetector(report, primary, extra, [0, -1, true, false]));
});
