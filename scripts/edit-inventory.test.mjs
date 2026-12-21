import assert from 'node:assert/strict';
import test from 'node:test';
import { editInventory } from './edit-inventory.mjs';

const scope = {first:7,source:'return a >= b'};
const allowed = [['>=','>'],['b','$&']];
const tuple = (from,to) => [7,from,to,[1,1],true,false];
const a = tuple('a >= b','a > b'), b = tuple('b','$&');

test('allow different anchors, literal dollar text and reordered verified edits',()=>{
  assert.ok(editInventory(scope,allowed,[b,a]).passes);
});

test('keep omissions, repeats and unscreened edits separate',()=>{
  assert.deepEqual(editInventory(scope,allowed,[a,tuple('>=','>'),tuple('>=','==')]),{
    extra:['return a == b'], repeated:['return a > b'], missing:['return a >= $&'], passes:false
  });
  assert.equal(editInventory(scope,allowed,[]).passes,false);
});

test('reject wrong scope, malformed, ambiguous or duplicate inventory entries',()=>{
  for (const bad of [[8,...a.slice(1)],tuple('x','y'),tuple('b','c\nd'),tuple('','a'),tuple('a','a')])
    assert.throws(()=>editInventory(scope,allowed,[bad]));
  assert.throws(()=>editInventory({...scope,source:'aaa'},[['aa','a']],[]));
  assert.throws(()=>editInventory(scope,[allowed[0],a.slice(1,3)],[]));
});
