import test from 'node:test';
import assert from 'node:assert/strict';
import { screenHistory } from './history-screen.mjs';

const site = { repo:'a/b', revision:'abc', file:'a.go', line:8, source:'  return a == b' };
const edit = [8,'==','<='];
const failed = { ...site, baselinePassed:true, edited:'  return a <= b',
  suite:'assertion-failed', assertion:'TestSibling' };
const passed = { ...failed, suite:'passed', assertion:undefined };
const status = (...runs) => screenHistory(site,[edit],runs)[0].status;

test('match the actual edited line across different tuple spellings', () => {
  const edits = [edit,[8,'a == b','a <= b'],[8,'==','>=']];
  assert.deepEqual(screenHistory(site,edits,[failed]).map(r => r.status),
    ['refuted','refuted','unresolved']);
  assert.equal(status(passed), 'eligible');
  assert.equal(status(failed,failed), 'refuted');
  for (const k of Object.keys(failed))
    assert.equal(status({...failed,[k]:undefined}), 'unresolved', k);
});

test('hold incomplete or conflicting suite evidence out of the draft', () => {
  assert.equal(status(), 'unresolved');
  assert.equal(status(failed,passed), 'unresolved');
  for (const patch of [{baselinePassed:false},{suite:'timeout'},{assertion:' '}])
    assert.equal(status({...failed,...patch}), 'unresolved');
  for (const bad of [[8,'=','!'],[9,'==','<='],[8,'x','y'],[8,'==','\n'],[8,'==','==']])
    assert.throws(() => screenHistory(site,[bad],[failed]),TypeError);
});
