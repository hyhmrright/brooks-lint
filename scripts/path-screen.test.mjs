import assert from 'node:assert/strict';
import test from 'node:test';
import { screenPaths } from './path-screen.mjs';

const site = { repo:'a/b', revision:'abc', file:'a.go', line:8, source:'return a == b' };
const veto = [8,'==','<='];
const keep = [8,'==','>='];
const failed = { ...site, edited:'return a <= b', baselinePassed:true,
  suite:'assertion-failed', assertion:'TestSibling' };
const passed = { ...site, edited:'return a >= b', baselinePassed:true, suite:'passed' };
const review = (after, runs = [failed,passed]) => screenPaths(site,[veto,keep],after,runs);

test('permit only verified removals and recheck regenerated paths', () => {
  const report = review([[8,'a == b','a >= b']]);
  assert.equal(report.ready,true);
  assert.deepEqual(report.removed.map(r => r.tuple),[veto]);
  assert.equal(review([keep,veto]).blocked[0].status,'refuted');
  assert.equal(review([keep,[8,'==','!=']]).blocked[0].status,'unresolved');
});

test('hold empty, conflicting or lossy replays', () => {
  assert.equal(review([]).ready,false);
  assert.equal(review([keep],[passed]).ready,false);
  assert.equal(review([keep],[failed]).ready,false);
  assert.equal(review([keep],[passed,failed,{...failed,suite:'passed'}]).ready,false);
  assert.equal(review([veto]).unexplained[0].edited,passed.edited);
});
