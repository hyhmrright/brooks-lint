import test from 'node:test';
import assert from 'node:assert/strict';
import { retainInputs } from './retain-inputs.mjs';

const removed = [{status:'refuted', tuple:[4,'<','!=',[0,-1],false,true]}];
const tie = [4,'<','<=',[0,0],false,true];
const zero = [4,'b','b || a == 0',[0,0],false,true];

test('reassign a duplicate witness only to an independently replayed survivor', () => {
  const result = retainInputs([...removed,...removed], [tie,zero], (t,args) => {
    if (t[1] === 'b') return [...t.slice(0,3),args,false,true];
  });
  assert.deepEqual(result, {tuples:[tie,[4,'b','b || a == 0',[0,-1],false,true]],pending:[]});
  assert.deepEqual(zero[3],[0,0]);
});

test('keep unique witnesses and surface unplaced inputs for review', () => {
  assert.deepEqual(retainInputs(removed,[zero],assert.fail),{tuples:[zero],pending:[[0,-1]]});
  assert.deepEqual(retainInputs(removed,[tie,zero],()=>null).pending,[[0,-1]]);
  assert.deepEqual(retainInputs(removed,[[4,'b','other',[0,-1],false,true]],assert.fail).pending,[]);
});

test('reject unconfirmed removals, changed edits, invalid inputs and equal outputs', () => {
  assert.throws(()=>retainInputs([{...removed[0],status:'unresolved'}],[],assert.fail));
  for (const invalid of [removed[0].tuple,tie,[4,'<','<=',[NaN,0],true,false],
    [4,'<','<=',[0,-1],false,false],[4,'<','<=',[0,-1],true,undefined]])
    assert.throws(()=>retainInputs(removed,[tie,zero],()=>invalid));
});
