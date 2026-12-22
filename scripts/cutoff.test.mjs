import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const base = { cutoff: 'export const due = x => x >= 3;', first: 2, range: [0,6],
  controls: [[[2],false],[[4],true]] };
const clean = `**Mode:** Test Quality Review
**Scope:** cutoff only
**Health Score:** 100/100
## Test Suite Map
Direct Boolean observations
## Findings
No findings.
## Summary
Endpoints unassessed.`;
function run(data, draft, status = 0) {
  const child = spawnSync(process.execPath, ['skills/brooks-test/scripts/check-witness.mjs',
    ...(draft ? ['--final'] : [])], { encoding:'utf8', input: JSON.stringify(data)+'\n'+(draft??'') });
  assert.equal(child.status, status, child.stderr+child.stdout);
  return status===2 ? child.stderr : JSON.parse(child.stdout);
}

test('cutoff replay checks both edits and binds the delivered report', () => {
  const group = run(base).groups[3];
  assert.deepEqual(group.map(t=>t[2]), ['x > 3','x >= 4']);
  run(base, clean, 2);
  const draft=clean.replace('100/100','95/100').replace('No findings.', [
    '### Warning','**[T5] Coverage Illusion — equality (Warning)**',
    'Symptom: '+group.map(t=>'`'+JSON.stringify(t)+'`').join(' '),
    'Source: The Art of Unit Testing — Test completeness principle',
    'Consequence: equality escapes','Remedy: assert equality'].join('\n'));
  assert.equal(run(base,draft).score,95);
  run(base,draft.replace(JSON.stringify(group[1]),''),2);
});

test('sibling catches the cutoff only and leaves endpoint evidence visible', () => {
  const data={...base,controls:[...base.controls,[[3],true]]};
  const r=run(data,clean);
  assert.equal(r.scope,'cutoff only');
  assert.equal(r.caught.length,3);
  assert.deepEqual(r.endpoints.map(e=>e.status),['survives','survives']);
  assert.equal(r.sha256.length,64);
  assert.equal(run(data,clean.replace('100/100','95/100'),1).sha256,undefined);
});

test('all comparison directions and malformed or contradictory evidence', () => {
  for (const op of ['<','<=','>','>=']) {
    const cutoff=base.cutoff.replace('>=',op);
    const r=run({...base,cutoff,controls:[[[0],op.startsWith('<')]]});
    assert.equal(Object.values(r.groups).flat().length,3);
    assert.equal(r.endpoints[0].status,'caught');
  }
  for (const patch of [{controls:[]},{controls:[[[3],false]]},{range:[3,6]},
    {cutoff:'const due = x => y >= 3;'}, {cutoff:base.cutoff+' extra()'}])
    run({...base,...patch},undefined,2);
});
