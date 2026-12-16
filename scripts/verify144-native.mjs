// Run only deterministic substitutions derived from pinned source. No report text.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { snapshot } from './test-upstream-blind.mjs';
import { load } from './equivalence-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { sourceEdits } from '../skills/brooks-test/scripts/source-edits.mjs';

const projects=load('verify140-projects','19f27ee886b462bee6e86d82a36f99a9eb1255d46253b1302b64e2250558c26b');
const catalog=[];
for(const [i,p] of projects.entries()) {
  const first=i?759:55;
  const lines=snapshot(process.argv[2],p)[0].content.split('\n').slice(first-1,i?770:61);
  const source=lines.join('\n'),range=i?[-720,720]:[-30,300];
  const inputs=Array.from({length:range[1]-range[0]+1},(_,k)=>[range[0]+k]);
  const expected=inputs.map(([n])=>{
    if(!i) return Math.min(255,Math.max(0,n));
    const r=n%360;
    return r>180?r-360:r< -180?r+360:r||0;
  });
  const controls=(i?[0,360,180,40,400,-35,-395,255,615,-200,-560]:[255,0,128,-20,270,0])
    .map(n=>[[n],expected[n-range[0]]]);
  const data={source,first,controls,range};
  const {groups,excluded,equivalents}=check(data);
  const {edits}=sourceEdits(source,first,inputs);
  function run(body) {
    const code=i?
      body.replace(lines[0],'function azimuthToBearing(angle) {')+
      '\nconsole.log(JSON.stringify('+JSON.stringify(inputs.flat())+'.map(azimuthToBearing)))':
      body+'\nimport json\nprint(json.dumps(list(map(_normalize_integer_rgb,range(-30,301)))))';
    const r=spawnSync(i?process.execPath:'python3',i?['--input-type=module','-']:['-I','-S','-'],
      {input:code,encoding:'utf8',timeout:10000});
    assert.equal(r.status,0,r.stderr);
    const values=JSON.parse(r.stdout);
    assert.equal(values.length,inputs.length);
    return values;
  }
  assert.deepEqual(run(source),expected);
  const verified={},vectors=new Map();
  for(const {id,edit} of edits) {
    const [line,from,to]=edit;
    const changed=lines.slice();
    changed[line-first]=changed[line-first].replace(from,()=>to);
    const values=run(changed.join('\n'));
    vectors.set(JSON.stringify(edit),values);
    const k=values.findIndex((v,k)=>v!==expected[k]);
    const caught=controls.some(([[n],v])=>values[n-range[0]]!==v);
    if (caught || k<0) {
      assert.ok(excluded.some(e=>e.status===(caught?'caught':'unchanged in domain') &&
        JSON.stringify(e.edit)===JSON.stringify(edit)));
    } else {
      const key=equivalents.find(e=>e.from===id)?.group??id;
      (verified[key]??=[]).push([...edit,inputs[k],expected[k],values[k]]);
    }
  }
  for(const {edit,matches} of equivalents) {
    assert.deepEqual(vectors.get(JSON.stringify(edit)),vectors.get(JSON.stringify(matches)));
  }
  assert.deepEqual(verified,groups);
  catalog.push({data,verified});
}
console.log(JSON.stringify(catalog,null,2));
