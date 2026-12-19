// Development follow-up. Only change the spelling of a generated edit.
// Retain surrounding words when the operator alone occurs more than once.
import assert from 'node:assert/strict';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { panel,prompt } from './verify173-panel.mjs';

export function anchor(source,[,from,to]) {
  const target=source.replace(from,()=>to);
  const left=from.split(' '),right=to.split(' ');
  let best=[from,to];
  for (let start=0;start<Math.min(left.length,right.length);start++) {
    if (start && left[start-1]!==right[start-1]) break;
    for (let end=0;end<Math.min(left.length,right.length)-start;end++) {
      if (end && left.at(-end)!==right.at(-end)) break;
      const a=left.slice(start,left.length-end).join(' ');
      const b=right.slice(start,right.length-end).join(' ');
      if (a.length<best[0].length && source.indexOf(a)===source.lastIndexOf(a) &&
          source.replace(a,()=>b)===target) best=[a,b];
    }
  }
  assert.equal(source.replace(best[0],()=>best[1]),target);
  return best;
}

export const development={
  arms:['anchor173'],
  panel:()=>panel('short173'),
  prompt(p) {
    const {config}=p;
    const edits=Object.values(check(config).groups).flat().map(t=>anchor(config.source,t));
    const slices=p.reads?Object.values(p.reads):[
      ['872,926p;1204,1216p','722,752p'],
      ['78,129p;153,164p;215,242p;254,259p','108,130p;286,310p'],
      ['38,44p;169,192p','666,706p']
    ][panel('short173').findIndex(q=>q.repo===p.repo)];
    const reads=Object.keys(p.reads??p.files).map((file,i)=>"nl -ba "+file+" | sed -n '"+slices[i]+"'").join('; ');
    return prompt(p,'exact172').replace('Use exactly three shell calls where possible. Batch all required reads first.',
      'Use two shell calls. Combine Setup, project reads and --brief in the first. Verify controls before drafting. Use only the exact printf pipeline for --joint in the second.')+
      ' For project reads use '+reads+'. For each tuple use the following unique [before,after] spelling in --brief order after checking that it gives the identical edited line. '+JSON.stringify(edits);
  }
};

// New development cohort. Do not substitute these sessions for rejected drafts.
export const retry={
  ...development,
  arms:['retry173'],
  prompt(p) {
    return development.prompt(p).replace('Input={','Copy the next two lines literally, starting with the opening brace.\n{')
      .replace('Use two shell calls.', 'Aim for two shell calls. If either check fails, correct the input and rerun until verified before delivering.');
  }
};
