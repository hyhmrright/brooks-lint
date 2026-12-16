import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projects, protectedProjects } from './verify159-panel.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { request } from './verify134-design.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

const clean='**Mode:** Test Quality Review\n**Scope:** supplied finite cases\n**Health Score:** 100/100\n## Findings\nNo findings.\n## Summary\nChecked all supplied cases.';
test('zero findings require direct protection of the entire finite domain',()=>{
  for (const [i,{config}] of protectedProjects.entries()) {
    const accepts=(c,text=clean)=>deliveryGate(c)(text).accepted;
    assert.equal(accepts(config),true);
    assert.equal(accepts(projects[i].config),false);
    assert.equal(accepts({...config,controls:config.controls.slice(1)}),false);
    assert.equal(accepts({...config,caller:['+',0,0]}),false);
    assert.equal(accepts({...config,previous:['stale']}),false);
    assert.equal(accepts(config,clean.replace('100/100','99/100')),false);
    assert.equal(accepts(config,clean.replace('No findings.','')),false);
  }
});

test('a missing tie can escape mutation sampling, and self-comparisons cannot certify it',()=>{
  const {config}=protectedProjects[1];
  const controls=config.controls.filter((_,i)=>i!==1);
  const accepts=controls=>deliveryGate({...config,controls})(clean).accepted;
  assert.equal(accepts(controls),false);
  assert.equal(accepts([...controls,[config.domain[1],'$out']]),false);
  assert.equal(accepts([...controls,[config.domain[1],12]]),false);
  assert.equal(accepts([...controls,[config.domain[1],11]]),true);
});


const records=load('verify159','dcdc5537f547d4d2ae97742b60884455ecf5ac07dfbf585149363453da561d46');
test('each paired turn keeps the two generated duties and protected controls have no T5 charges',()=>{
  const traces=new Set();
  for (const arm of ['base','candidate','clean','compact']) {
    const protectedArm=['clean','compact'].includes(arm);
    const panel=protectedArm?protectedProjects:projects;
    for (const [index,p] of panel.entries()) {
      const rows=records.filter(r=>r.arm===arm && r.index===index);
      assert.deepEqual(rows.map(r=>r.round),[1,2,3]);
      const gate=deliveryGate(p.config,{audit:true});
      const expected=Object.keys(check(p.config).groups);
      assert.equal(expected.length,protectedArm?0:2);
      for (const r of rows) {
        assert.equal(r.prompt,digest(request(p)));
        assert.equal(r.commit,p.commit);
        assert.ok(r.visible);
        assert.ok(r.usage.input_tokens>0 && r.usage.output_tokens>0);
        traces.add(r.trace);
        const result=gate(r.answer);
        assert.equal(result.accepted,r.accepted);
        assert.ok(result.accepted);
        assert.equal(result.score,r.score);
        assert.ok(!result.proposals.truncated && result.proposals.examples.every(e=>e.status==='survives'));
        for (const key of expected) assert.ok(result.groups[key]?.length);
        if (protectedArm) {
          assert.deepEqual(result.groups,{});
          assert.equal(result.proposals.examples.length,0);
          // The synthetic TestExtra name was flagged once for Go test selection.
          const selection=arm==='compact' && index===0 && r.round===2;
          if (selection) assert.match(r.answer,/T1 Test Obscurity .*TestExtra/);
          assert.equal(result.score,selection?99:100);
        }
      }
    }
  }
  assert.equal(traces.size,36);
  assert.equal(records.length,36);
});

test('prior endpoint evidence blocks incomplete drafts until the assertions catch it',()=>{
  for (const index of [1,2]) {
    const {config}=projects[index];
    const answers=records.filter(r=>r.index===index && ['base','candidate'].includes(r.arm));
    const gate=deliveryGate(config);
    const groups=answers.map(r=>gate(r.answer).groups);
    const history={'paths:FF':groups.find(g=>g['paths:FF'])['paths:FF']};
    const incomplete=answers.find((_,i)=>!groups[i]['paths:FF']);
    assert.equal(deliveryGate({...config,history})(incomplete.answer).accepted,false);
    const protectedConfig=protectedProjects[index].config;
    assert.equal(deliveryGate({...protectedConfig,history})(clean).accepted,true);
  }
});
