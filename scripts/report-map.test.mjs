import assert from 'node:assert/strict';
import test from 'node:test';
import { mapOpener } from './report-map.mjs';

const first = 'Scoring is provisional and balanced.';
const report = body => '# Review\n## Test Suite Map\n\n' + body + '\n## Findings\n### Warning\n## Summary';

test('check the first nonblank line verbatim with either newline convention', () => {
  const text = report(first + '\nScope.');
  assert.ok(mapOpener(text, first));
  assert.ok(mapOpener(text.replaceAll('\n', '\r\n'), first));
  for (const body of ['', 'Balanced and provisional.', first + ' ', 'Intro\n' + first,
    first + '\n' + first, '## Test Suite Map\n' + first, first + '\n## Findings'])
    assert.equal(mapOpener(report(body), first), false);
  assert.equal(mapOpener(report('') + '\n' + first, first), false);
  assert.equal(mapOpener(text.replace('## Findings', '## Summary'), first), false);
  for (const line of ['', ' ', null, first + '\n']) assert.throws(() => mapOpener(text, line));
});
