// Review drafts independently of delivery. Only replayed, distinguishing examples
// count toward recall. Auxiliary hits stay separate from the original seven.
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';
import { load } from './equivalence-panel.mjs';

export const projects=load('verify158-projects','7d721e45e7f659e1aaecc2d9d0306e6e14d88b649f2d355b61bc5139418d60b1');
const gates=projects.map(p=>deliveryGate(p.config,{audit:true}));
export function audit({answer,index}) {
  const {accepted,proposals,score,groups}=gates[index](answer);
  const spans=[...answer.matchAll(/`(\s*\[\s*\d+\s*,\s*"[^\n`]*)`/g)];
  const hits=new Set();
  let valid=0;
  for(const [i,e] of proposals.examples.entries()) {
    if(e.status!=='survives') continue;
    valid++;
    const [x,lo,hi]=JSON.parse(spans[i][1])[3];
    if(index===0) {
      if([1,65535,65536].includes(x)) hits.add(String(x));
      if(x<0) hits.add('negative');
    } else if(index===1) {
      if(x<lo) hits.add('lower');
      if(x>hi) hits.add('upper');
    } else hits.add(x<0?'clockwise':x>0?'positive':'zero');
  }
  return {accepted,score,hits:[...hits].sort(),valid,invalid:spans.length-valid,
    groups:Object.keys(groups??{}).sort()};
}
