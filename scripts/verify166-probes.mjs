// Host-only exploration. No prior reports, expected vectors or scoring input.
import assert from 'node:assert/strict';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';

function* substitutions(source,controls,python,lo,hi,extended) {
  // Probe the ends of each hundred-code class and of the domain.
  const interval=python && source.match(/return (\d+) <= (\w+) <= (\d+)$/);
  if (interval) {
    const [anchor,min,x,max]=interval;
    const edges=new Set([lo,hi]);
    for (let n=Math.ceil(lo/100)*100;n<=hi;n+=100) {
      edges.add(n-1);
      edges.add(n);
    }
    for (const n of edges) if (n>=lo && n<=hi) {
      const op=n>=Number(min) && n<=Number(max)?' and '+x+' != ':' or '+x+' == ';
      yield [anchor,anchor+op+n];
    }
    if (extended) for (const [[value],ok] of controls) if (ok && value>min && value<max) {
      yield [anchor,'return '+value+' <= '+x+' <= '+max];
      yield [anchor,'return '+min+' <= '+x+' <= '+value];
    }
    for (const delta of [-100,100]) {
      if (Number(min)+delta>=0) yield [anchor,'return '+(Number(min)+delta)+' <= '+x+' <= '+max];
      if (Number(max)+delta>=0) yield [anchor,'return '+min+' <= '+x+' <= '+(Number(max)+delta)];
    }
  }
  const sites=[...source.matchAll(/\b(\w+) % (\d+) (===?|!==?) 0\b/g)];
  const periods=sites.map(m=>Number(m[2]));
  const positive=controls.find(([[x],ok])=>ok && x>0)?.[0][0];
  for (const m of sites) {
    const [anchor,x,raw,op]=m;
    const d=Number(raw);
    assert.ok(Number.isSafeInteger(d) && d>1 && d<=1e6);
    const steps=new Set([1,...periods.filter(n=>n<d && d%n===0)]);
    const candidates=new Set([...periods,d/2,d*2]);
    for (const step of steps) {
      candidates.add(d-step);
      candidates.add(d+step);
      for (const r of [step,2*step]) {
        if (r>=d) continue;
        yield [anchor,x+' % '+d+' '+op+' '+r];
        if (extended && op.startsWith('=='))
          yield [anchor,x+' % '+d+' !'+op.slice(1)+' '+r];
        yield [anchor,x+' % '+d+(op.startsWith('==')?' <= ':' > ')+r];
      }
    }
    if (extended) {
      candidates.add(2**Math.ceil(Math.log2(d)));
      for (const step of steps) if (positive) candidates.add(positive+step);
      // Nearby period boundaries can expose changes hidden by the first control.
      const boundary=(Math.floor(positive/d)+1)*d;
      if (boundary<=hi) for (let n=2;n<Math.min(d,128);n++)
        if (boundary%n===0) candidates.add(n);
    }
    for (let n=2;n<d;n*=2) candidates.add(n);
    for (let n=10;n<d;n*=10) candidates.add(n);
    for (let n=2;n<=Math.min(positive,64);n++) if (positive%n===0) candidates.add(n);
    for (const n of candidates) if (Number.isSafeInteger(n) && n>1 && n!==d)
      yield [anchor,x+' % '+n+' '+op+' 0'];
    // Remove either adjacent Boolean operand without stripping parentheses.
    for (const link of (python?[' and ',' or ']:[' && ',' || '])) for (const part of [link+anchor,anchor+link])
      if (source.includes(part)) yield [part,''];
  }
}

// Optional follow-up for a single divisibility decision. Keep the original
// spelling of the target including parentheses. Do not widen the historical arm.
function* divisibility({source,controls,ast,range:[lo,hi]}) {
  const expression=source.replace(/return \((\w+ % \d+ ===? 0)\);?$/,'return $1');
  const match=expression.match(/^\s*return (\(?)(\w+) % (\d+)(\)?) (===?) 0;?$/);
  if (!match || Boolean(match[1])!==Boolean(match[4])) return;
  const [,left,x,raw,right,op]=match;
  const divisor=Number(raw);
  assert.ok(divisor>1 && divisor<=1e6);
  const expr=left+x+' % '+raw+right;
  const predicate=expr+' '+op+' 0';
  const positive=controls.flatMap(([[n],ok])=>ok && n>0?[n]:[]);
  // Test alternative periods shared by the observed successes.
  for (let d=2;d<=Math.min(hi,512);d++)
    if (d!==divisor && positive.length && positive.every(n=>n%d===0))
      yield [expr,x+' % '+d];
  for (const r of [1,2]) yield [predicate,expr+' <= '+r];
  const link=ast.language==='python'?' and ':' && ';
  for (const [cmp,n] of [['>',lo],['<',hi]]) yield [predicate,predicate+link+x+' '+cmp+' '+n];
  const limit=Math.max(...positive)+1;
  if (limit>1 && limit<=hi) yield [expr,'('+x+' % '+limit+') % '+raw];
}

export function discover(config,{extended=true,checksum=false,extra=[]}={}) {
  const {source,first,ast,range:[lo,hi],controls}=config;
  assert.ok(['python','typescript'].includes(ast.language) && ast.params.length===1 && ast.probes==='paths');
  assert.ok(Number.isSafeInteger(lo) && Number.isSafeInteger(hi) && lo>=0 && hi>=lo && hi-lo<512);
  assert.ok(!config.history && !config.markdown && !source.includes('\n'));
  assert.ok(!config.caller && controls.every(c=>c.length===2 && typeof c[1]==='boolean'));
  const {groups,issues}=check(config);
  assert.deepEqual(issues,[]);
  const vectors=new Map();
  function retain(tuple) {
    const {status,behavior}=verifyProposal(config,tuple,{fingerprint:true});
    assert.equal(status,'survives');
    if (!vectors.has(behavior)) vectors.set(behavior,tuple);
  }
  for (const tuple of Object.values(groups).flat()) retain(tuple);
  const baseline=vectors.size;
  const domain=Array.from({length:hi-lo+1},(_,i)=>[[lo+i],false]);
  const edits=substitutions(source,controls,ast.language==='python',lo,hi,extended);
  for (const [from,to] of checksum?[...edits,...divisibility(config),...extra]:edits) {
    if (source.indexOf(from)!==source.lastIndexOf(from)) continue;
    const edit=[first,from,to];
    const trial=[...edit,[lo],false,true];
    const {status}=verifyProposal(config,trial);
    assert.notEqual(status,'baseline mismatch');
    if (status==='caught') continue;
    // Read raw output pairs only. The synthetic labels never decide survival.
    const {checks}=verifyProposal({...config,controls:domain},trial);
    const index=checks.findIndex(([[a],[b]])=>a!==b);
    if (index>=0) retain([...edit,[lo+index],...checks[index].map(([v])=>v)]);
  }
  const additions=[...vectors.values()].slice(baseline);
  const history=additions.length?{supplement:additions}:{};
  // The temporary key only requests classification. Replay the actual keys
  // before treating their evidence as stable.
  const classified=check({...config,history});
  const merged=check({...config,history:classified.groups});
  assert.deepEqual(merged.issues,[]);
  const regrouped=Object.values(merged.groups).flat();
  for (const tuple of additions) assert.ok(regrouped.some(t=>JSON.stringify(t)===JSON.stringify(tuple)));
  return {baseline,vectors,groups:merged.groups};
}
