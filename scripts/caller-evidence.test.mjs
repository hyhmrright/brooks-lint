import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyClaim } from './caller-evidence.mjs';

const claim = { revision: 'abc', edit: 'a <= b', caller: 'Fixed', input: [0, 0] };
const run = { ...claim, baselinePassed: true, suite: 'passed', supported: true,
  reached: true, originalAssertion: 'passed', editedAssertion: 'expected-difference' };
const check = patch => classifyClaim(claim, { ...run, ...patch });

test('a sibling assertion vetoes whole-suite credit even through another caller', () => {
  assert.equal(check({}), 'detected');
  assert.equal(classifyClaim({ ...claim, caller: ' ' }, { ...run, caller: ' ' }), 'unresolved');
  assert.equal(check({ suite: 'assertion-failed', caller: 'Sibling' }), 'refuted');
  for (const patch of [{ baselinePassed: false }, { revision: 'other' }, { edit: 'a < b' }])
    assert.equal(check({ suite: 'assertion-failed', ...patch }), 'unresolved');
});

test('require the same caller, ordered input and observed assertion difference', () => {
  assert.equal(check({ reached: false }), 'unreachable');
  assert.equal(check({ editedAssertion: 'passed' }), 'masked');
  for (const patch of [{ caller: 'Variable' }, { input: [0, 86400] }, { supported: false },
    { suite: 'timeout' }, { editedAssertion: 'panic' }, { originalAssertion: 'failed' }])
    assert.equal(check(patch), 'unresolved');
  for (const key of Object.keys(run)) assert.equal(check({ [key]: undefined }), 'unresolved');
  assert.equal(classifyClaim({ ...claim, input: [1, 0] }, { ...run, input: [0, 1] }), 'unresolved');
});
