import assert from 'node:assert/strict';
import test from 'node:test';
import { reportCitations } from './report-citations.mjs';

const finding = source => '**T5 Coverage Illusion — Boundary (Warning)**\nSymptom: missing\n' + source + '\nConsequence: drift\nRemedy: check';
const report = (...blocks) => ['## Findings', ...blocks, '## Summary', good].join('\n');
const good = 'Source: How Google Tests Software — Change coverage';

test('check canonical titles and a principle separately for each compact finding', () => {
  const text = report(finding(good), finding('Source: xUnit Test Patterns — Obscure Test'));
  assert.deepEqual(reportCitations(text.replaceAll('\n', '\r\n')), { findings: 2, invalid: [] });
});

test('a valid neighbor or summary cannot supply a missing or duplicated source', () => {
  for (const bad of ['', 'Source: tests.go:3', 'Source: Google — Coverage', good + '\n' + good,
    'Source: How Google Tests Software —   ', 'Source: How Google Tests Software — ...']) {
    assert.deepEqual(reportCitations(report(finding(good), finding(bad))), { findings: 2, invalid: [2] });
  }
});

test('reject incomplete or ambiguous compact report boundaries', () => {
  for (const text of ['', report(), report(finding(good)) + '\n## Summary', report(finding(good)).replace('## Summary', '')])
    assert.throws(() => reportCitations(text), /compact/);
});
