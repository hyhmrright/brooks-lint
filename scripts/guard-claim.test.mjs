import test from 'node:test';
import assert from 'node:assert/strict';
import { guardClaim } from './guard-claim.mjs';

const run = { active: [false, true], inactive: [false, false] };
const claim = 'Guard=[false,true,false,false]';
const report = text => '## Test Suite Map\r\n' + text + '\r\n## Findings\r\n';
const audit = text => guardClaim(report(text), run, structuredClone(run));

test('compare both directions and masking independently of report scoring', () => {
  assert.equal(audit('`' + claim + '`.'), 'verified');
  assert.equal(audit('Guard = [true, false, false, false]'), 'contradicted');
  assert.equal(audit('Guard=[false,true,false,true]'), 'contradicted');
  assert.equal(audit('No example'), 'missing');
  for (const value of ['[0,1,0,0]', '[]', '[', '[false, true,]'])
    assert.equal(audit('Guard=' + value), 'invalid');
  assert.equal(audit(claim + ' ' + claim), 'invalid');
  assert.equal(guardClaim(report('') + claim, run, run), 'invalid');
  assert.equal(audit('## Findings\n' + claim), 'invalid');
});

test('refuse ambiguous or unobservable reference executions', () => {
  const check = other => guardClaim(report(claim), run, other);
  assert.throws(() => check({ ...run, inactive: [false, true] }), /disagree/);
  assert.throws(() => check({ ...run, active: Array(2) }), TypeError);
  for (const invalid of [{ ...run, active: [true, true] }, { ...run, inactive: [true, true] }])
    assert.throws(() => guardClaim(report(claim), invalid, invalid), /observable/);
});
