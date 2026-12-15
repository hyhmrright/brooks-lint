import assert from 'node:assert/strict';
import { domain,oracle } from './verify125-design.mjs';

// Describe the verified portion of a difference. Never replace the exact
// identity in the decision procedure with one of these coarser projections.
export function explain(i,plan,assessment) {
  const effects=new Map();
  for (const {id,d,example} of plan.witnesses) {
    if (effects.has(id)) continue;
    const changes=domain(i).flatMap(args=>{
      const original=oracle(i,args);
      // Replay the same edit at each input. The example's proposed output
      // only applies to its own input, so read the measured result instead.
      const claim=plan.verify(JSON.stringify([...example.slice(0,3),args,original,example[5]]));
      assert.equal(claim.id,id);
      assert.ok(Object.hasOwn(claim,'changed'));
      return original===claim.changed?[]:[{args,original,changed:claim.changed}];
    });
    effects.set(id,{duty:plan.labels[d],changes});
  }
  const rounds=assessment.summary.rounds.map(r=>r.direct.classes.map(id=>effects.get(id)));
  const project=(round,level)=>new Set(round.flatMap(({duty,changes})=>
    changes.map(({args,changed})=>JSON.stringify([duty,args,changed].slice(0,level)))));
  const minus=(a,b)=>[...a].filter(key=>!b.has(key)).map(key=>JSON.parse(key));
  return assessment.differences.map(({rounds:[a,b],rawTie,evidenceTie,different})=>{
    const result={rounds:[a,b],rawTie,evidenceTie,different};
    for (const [index,name] of ['duties','inputs','outputs'].entries()) {
      const left=project(rounds[a-1],index+1),right=project(rounds[b-1],index+1);
      result[name]={lost:minus(left,right),added:minus(right,left)};
    }
    return result;
  });
}
