import { readFileSync } from 'node:fs';
import { snapshot } from './test-upstream-blind.mjs';
import { digest } from './codex-eval.mjs';
import assert from 'node:assert/strict';

const load=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));
const matrix=load('verify154-projects')[1];
matrix.config=load('verify154-controls')[1];
matrix.config.ast.probes='paths';
const motion=load('verify159-projects')[2];
motion.scope='the entire clamp.test.ts';
motion.config.ast.probes='interval';
motion.config.controls=[[[100,200,99],100],[[100,200,201],200],[[100,200,150],150]];
const bild=load('verify160-projects')[0];
bild.scope='the complete TestClamp table, including controls outside the witness domain';
bild.config.ast.probes='interval';
bild.config.controls=[[[0,0,1],0],[[0,1,1.5],1],[[200,0,1],1],[[-4561200,0,1],0]];
const boltons={
  repo:'mahmoud/boltons',commit:'d31d821d56c8f7756af9c30a864077f2e5855321',
  files:{
    'boltons/mathutils.py':'f832235006d1a1fac34ff0d83f0f9819d00a3086cfb4df6169212b4d8d31d4fe',
    'tests/test_mathutils.py':'56fc062f5fce1a77f066468743b354a22bcd21a8df136efbb45937aecb4af842'
  },
  entry:'clamp in boltons/mathutils.py',
  scope:'only the two explicit two-bound assertions in tests/test_mathutils.py lines 19 and 21',
  format:'[x,lower,upper] numbers with x in [-1,0,0.25,1,5] in that order, lower=0, upper=1. Clip to the closed interval. Change only the final return.',
  config:{first:69,source:'    return min(max(x, lower), upper)',
    ast:{language:'python',params:['x','lower','upper'],types:['float','float','float'],probes:'paths'},
    domain:[-1,0,0.25,1,5].map(x=>[x,0,1]),
    controls:[[[0,0,1],0],[[-1,0,1],0],[[1,0,1],1],[[5,0,1],1]]}
};
const decimal={
  repo:'shopspring/decimal',commit:'a5eee101f66d97f2d1bde1b6d1ebea3a93897354',
  files:{
    'decimal.go':'c85f0114a2e748d2f85201293d05e9c07b1771c2cacb1cf25725f99daa74a774',
    'decimal_test.go':'4600eb97de04abc5812b24fb4de349d130a0c8ea098cc695d933f8140614ed8b'
  },
  entry:'the final return of Decimal.GreaterThanOrEqual',
  scope:'all GreaterThanOrEqual assertions in TestDecimal_Equalities',
  format:'[cmp] integer in [-1,0,1] in this order. Each comparison outcome is independently required. Return whether the first decimal is at least the second. Trace Cmp but mutate only line 981.',
  config:{first:981,source:'\treturn cmp == 1 || cmp == 0',
    ast:{language:'go',params:['cmp'],probes:'cases'},
    domain:[[-1],[0],[1]],controls:[[[0],true],[[1],true],[[-1],false]]}
};
export const panel=[matrix,motion,bild,boltons,decimal];
export function originals(root,p) {
  const files=snapshot(root,p);
  assert.equal(files.length,Object.keys(p.files).length);
  for (const f of files) assert.equal(digest(f.content),p.files[f.path]);
  const {first,source}=p.config;
  assert.ok(files.some(f=>f.content.split('\n').slice(first-1,first-1+source.split('\n').length).join('\n')===source));
  return files;
}
