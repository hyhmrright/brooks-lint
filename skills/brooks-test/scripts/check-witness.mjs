// Read-only finite replay of supplied expressions. Never import the reviewed project.
import { isDeepStrictEqual as equal } from 'node:util';
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decisionEdits } from './decision-ast.mjs';
import { sourceEdits } from './source-edits.mjs';
import { validCitation, validMap, validateOpener } from './compact-report.mjs';
import { screenPaths } from './path-screen.mjs';
import { scoreFindings } from '../../brooks-health/scripts/score-dashboard.mjs';

function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
function integer(n) {
  requireThat(Number.isSafeInteger(n), 'expected safe integer');
  return n;
}
function string(s) {
  requireThat(typeof s === 'string', 'expected string');
  return s;
}
function list(xs) {
  requireThat(Array.isArray(xs), 'expected array');
  return xs;
}
function fields(obj, allowed) {
  requireThat(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k => allowed.includes(k)), 'unexpected field');
}

function finite(n) {
  requireThat(Number.isFinite(n),'expected finite number');
  return n;
}
function decimal(s) {
  requireThat(/^-?(0|[1-9]\d{0,6})%?$/.test(string(s)),'invalid decimal component');
  return s;
}
function floatResult(n) {
  requireThat(!Object.is(n,-0),'unsupported negative zero');
  return finite(n);
}
function ordered(a,b,compare) {
  if (typeof a==='string') return compare(a,string(b));
  return compare(finite(a),finite(b));
}
const binary = {
  'order>': (a,b)=>ordered(a,b,(x,y)=>x>y),
  'order<': (a,b)=>ordered(a,b,(x,y)=>x<y),
  'order>=': (a,b)=>ordered(a,b,(x,y)=>x>=y),
  'order<=': (a,b)=>ordered(a,b,(x,y)=>x<=y),
  'float+': (a,b)=>floatResult(finite(a)+finite(b)),
  'float-': (a,b)=>floatResult(finite(a)-finite(b)),
  'float*': (a,b)=>floatResult(finite(a)*finite(b)),
  pyMod: (a,b)=>{
    requireThat(integer(b)>0,'expected positive modulus');
    const residue=BigInt(integer(a))%BigInt(b);
    return Number(residue<0n?residue+BigInt(b):residue);
  },
  jsMin: (a,b) => Math.min(finite(a),finite(b)),
  jsMax: (a,b) => Math.max(finite(a),finite(b)),
  '+': (a,b) => integer(integer(a)+integer(b)),
  '-': (a,b) => integer(integer(a)-integer(b)),
  '*': (a,b) => integer(integer(a)*integer(b)),
  div: (a,b) => integer(Number(BigInt(integer(a))/BigInt(integer(b)))),
  mod: (a,b) => integer(Number(BigInt(integer(a))%BigInt(integer(b)))),
  '>': (a,b) => integer(a)>integer(b),
  '<': (a,b) => integer(a)<integer(b),
  '>=': (a,b) => integer(a)>=integer(b),
  '<=': (a,b) => integer(a)<=integer(b),
  '=': equal,
  pair: (a,b) => [a,b],
  min: (a,b) => Math.min(integer(a),integer(b)),
  max: (a,b) => Math.max(integer(a),integer(b)),
  split: (s,sep) => string(s).split(string(sep)),
  take: (xs,i) => list(xs).slice(0,integer(i)),
  slice: (xs,i) => list(xs).slice(integer(i)),
  at: (xs,i) => {
    requireThat(Object.hasOwn(list(xs), integer(i)), 'missing element');
    return xs[i];
  },
};
const unary = {
  decimalPart: s => Number(decimal(s).replace(/%$/,'')),
  percentSuffix: s => decimal(s).endsWith('%'),
  length: s => [...string(s)].length,
  bits: n => {
    requireThat(integer(n)>=0, 'negative bits');
    return n===0 ? 0 : n.toString(2).length;
  },
  i32: n => Number(BigInt.asIntN(32, BigInt(integer(n)))),
  u16: n => Number(BigInt.asUintN(16, BigInt(integer(n)))),
  u32: n => Number(BigInt.asUintN(32, BigInt(integer(n)))),
  // Fixed JS split modes. Never compile a user-supplied regex.
  slashes: s => string(s).split(/\/+/),
  afterWord: s => string(s).split(/(?<=\w)\/+/),
  trimLastEmpty: xs => list(xs).length>1 && xs.at(-1)==='' ? xs.slice(0,-1) : xs,
  dropLeadingEmpty: xs => list(xs)[0]==='' ? xs.slice(1) : xs,
};

function compute(expr, args, out, depth=0) {
  requireThat(depth<48, 'expression too deep');
  if (typeof expr==='number') return integer(expr);
  if (typeof expr==='boolean') return expr;
  if (typeof expr==='string') {
    if (expr==='$out' && out!==undefined) return out;
    if (!expr.startsWith('$')) return expr;
    requireThat(/^\$\d+$/.test(expr) && Object.hasOwn(args,expr.slice(1)), 'unknown argument');
    return args[expr.slice(1)];
  }
  const [op,...xs]=list(expr);
  const run=x=>compute(x,args,out,depth+1);
  string(op);
  if (op==='scale' && xs.length===3) {
    const [n,d,f]=xs.map(run).map(integer);
    return finite((n/d)*f);
  }
  if (op==='stride' && xs.length===4) {
    const [s,start,stop,step]=xs.map(run);
    requireThat(integer(start)>=0 && integer(stop)>=0 && integer(step)>0,'invalid stride');
    return [...string(s)].slice(start,stop).filter((_,k)=>k%step===0);
  }
  if (op==='literal' && xs.length===1) return xs[0];
  if (op==='if' && xs.length===3) {
    const condition=run(xs[0]);
    requireThat(typeof condition==='boolean','expected condition');
    return run(condition ? xs[1] : xs[2]);
  }
  if (Object.hasOwn(binary,op) && xs.length===2) return binary[op](...xs.map(run));
  if (Object.hasOwn(unary,op) && xs.length===1) return unary[op](run(xs[0]));
  throw new Error('unsupported operator or arity');
}

// Each row uses the same pair of implementations for the witness and all controls.
function replay({before,after,controls}, tuple) {
  requireThat(list(tuple).length===6 && integer(tuple[0])>0 &&
    string(tuple[1]).length && string(tuple[2])!==tuple[1] && !/[\r\n]/.test(tuple[1]+tuple[2]), 'invalid edit');
  requireThat(list(controls).length, 'missing controls');
  const run=args=>[before,after].map(fn=>compute(fn,list(args)));
  const outputs=run(tuple[3]);
  const checks=controls.map(control=>{
    requireThat([2,3].includes(list(control).length),'invalid control');
    const [args,expected,caller='$out']=control;
    return run(args).map(out=>[compute(caller,args,out),compute(expected,args,out)]);
  });
  const fails=i=>checks.some(pair=>!equal(...pair[i]));
  const status=fails(0)?'baseline mismatch':fails(1)?'caught':
    equal(...outputs)?'unchanged':!equal(outputs,tuple.slice(4))?'wrong output':'survives';
  return {status,outputs,checks};
}

function id(value) {
  requireThat(string(value).trim()===value && value.length>0,'invalid behavior');
  return value;
}

// One distinguishing input per edit, retaining distinct edits for the same duty.
function productDomain(product) {
  const [prefixes,...axes]=list(product);
  requireThat(list(prefixes).length && axes.length && axes.length<=8 &&
    prefixes.every(p=>Array.isArray(p) && p.length===prefixes[0].length && p.length<=16),
    'expected argument prefixes and axes');
  let domain=prefixes;
  for (const axis of axes) {
    let values=axis;
    if (!Array.isArray(axis)) {
      fields(axis,['range']);
      const [lo,hi]=list(axis.range);
      requireThat(axis.range.length===2 && integer(lo)<=integer(hi) && hi-lo<8192,'invalid product range');
      values=Array.from({length:hi-lo+1},(_,k)=>lo+k);
    }
    requireThat(values.length && domain.length*values.length<=8192,'invalid product size');
    domain=domain.flatMap(args=>values.map(v=>[...args,v]));
  }
  return domain;
}

function prepare({domain,range,product,controls,caller}) {
  if (product!==undefined) {
    requireThat(domain===undefined && range===undefined,'choose a single domain');
    domain=productDomain(product);
  }
  if (range!==undefined) {
    const [lo,hi]=list(range);
    requireThat(domain===undefined && range.length===2 && integer(lo)<=integer(hi) && hi-lo<8192,
      'use one inclusive integer range or domain');
    domain=Array.from({length:hi-lo+1},(_,i)=>[lo+i]);
  }
  if (caller!==undefined) {
    requireThat(Array.isArray(caller),'expected caller expression');
    controls=list(controls).map(c=>{
      requireThat(list(c).length===2,'use either common or individual callers');
      return [...c,caller];
    });
  }
  const inputs=[...list(domain),...list(controls).map(c=>list(c)[0])];
  requireThat(domain.length && controls.length && inputs.every(Array.isArray),'missing inputs');
  return {inputs,domain,controls};
}

// Separately verify a proposed substitution without executing it or treating
// an individually valid example as proof of report coverage.
export function verifyProposal(config,tuple,{fingerprint=false}={}) {
  const {source,first,ast}=config;
  const {inputs,domain,controls}=prepare(config);
  const [line,from,to,args]=list(tuple);
  requireThat(domain.some(row=>equal(row,args)),'outside domain');
  const raw=string(source).replace(/\r?\n$/,'').split(/\r?\n/);
  requireThat(raw.length<=80 && integer(first)>0 && inputs.length<=50000,'invalid proposal size');
  requireThat(typeof from==='string' && from && raw[line-first]?.includes(from) &&
    raw[line-first].indexOf(from)===raw[line-first].lastIndexOf(from),'missing or ambiguous source anchor');
  const pair=decisionEdits(raw,inputs,null,ast,[integer(line)-first,from,to]);
  const result=replay({...pair,controls},tuple);
  if (fingerprint && result.status==='survives') {
    // Compare within one frozen configuration only. Stream to bound memory.
    const hash=createHash('sha256');
    for (const input of domain) {
      const outputs=[compute(pair.before,input),compute(pair.after,input)];
      hash.update(JSON.stringify(outputs)+'\n');
    }
    result.behavior=hash.digest('hex');
  }
  return result;
}

// A threshold contract has two duties. Classify on the entire frozen
// domain, never on the one example chosen by the report author.
function outcome(row,domain) {
  const directions=new Set();
  for (const args of domain) {
    const before=compute(row.before,args), after=compute(row.after,args);
    if (before!==after) directions.add(before?'accept':'reject');
  }
  requireThat(directions.size===1,'ambiguous threshold outcome');
  return [...directions][0];
}

// Partition by the original short-circuit route and selected numeric operand.
// A changed Boolean result also records where evaluation stopped in the edit,
// distinguishing rejection at the lower bound from rejection at the upper one.
function route(tree,args) {
  let path='';
  while (Array.isArray(tree)) {
    const [op,a,b,c]=tree;
    if (op==='if') {
      // Left-associated chains can short-circuit inside the guard itself.
      // The lowering of != to if(eq, false, true) is a single comparison.
      if (Array.isArray(a) && a[0]==='if' && !(a[2]===false && a[3]===true))
        path+='('+route(a,args)+')';
      const yes=compute(a,args);
      path+=yes?'T':'F';
      tree=yes?b:c;
    } else if (['min','max','jsMin','jsMax'].includes(op)) {
      const x=compute(a,args), y=compute(b,args);
      const left=op==='min' || op==='jsMin'?x<=y:x>=y;
      path+=left?'L':'R';
      tree=left?a:b;
    } else break;
  }
  return path;
}

const pathMode=ast=>['paths','interval','cases'].includes(ast?.probes);

// Only for an explicit finite Boolean contract with independently specified
// rows. Equal failure sets mean the same corrective assertions catch the edits.
function affectedCases({before,after},domain) {
  const indices=[];
  for (const [index,args] of domain.entries()) {
    if (compute(before,args)!==compute(after,args)) indices.push(index);
  }
  requireThat(indices.length,'no changed cases');
  return 'cases:'+indices.join('|');
}

function affectedPaths({before,after},domain) {
  const paths=new Set();
  for (const args of domain) {
    const expected=compute(before,args);
    if (equal(expected,compute(after,args))) continue;
    const suffix=typeof expected==='boolean'?
      (expected?'.accept.':'.reject.')+route(after,args):'';
    paths.add(route(before,args)+suffix);
  }
  requireThat(paths.size,'no changed paths');
  return 'paths:'+[...paths].sort().join('|');
}

function discover(data) {
  const {source,first,range,ast,history}=data;
  const {inputs,domain,controls}=prepare(data);
  const {edits,lines}=sourceEdits(source,first,inputs,ast);
  requireThat(edits.length*inputs.length<=50000,'too many probes');
  const rows=[],excluded=[];
  for (const {id,edit,before,after} of edits) {
    const row={id,before,after,controls};
    let found=false;
    for (const args of domain) {
      const outputs=[compute(before,args),compute(after,args)];
      if (found || equal(...outputs)) continue;
      rows.push({...row,tuple:[...edit,args,...outputs]});
      found=true;
      // Later inputs can still expose arithmetic outside the AST contract.
      if (ast===undefined) break;
    }
    if (!found) excluded.push({id,edit,status:'unchanged in domain'});
  }
  // Show the actual assertion operands even when no edit survives.
  const baseline=controls.map(control=>{
    requireThat([2,3].includes(control.length),'invalid control');
    const [args,expected,outer='$out']=control;
    const helper=compute(edits[0].before,args);
    return {args,helper,actual:compute(outer,args,helper),expected:compute(expected,args,helper)};
  });
  const mismatch=baseline.find(row=>!equal(row.actual,row.expected));
  requireThat(!mismatch,'baseline mismatch '+JSON.stringify(mismatch));
  const surviving=rows.filter(row=>{
    const {status}=replay(row,row.tuple);
    if (status==='survives') return true;
    excluded.push({id:row.id,edit:row.tuple.slice(0,3),status});
    return false;
  });
  if (ast?.probes==='threshold' || pathMode(ast)) {
    const cases=ast.probes==='cases';
    if (cases) requireThat(Array.isArray(data.domain) && domain.length<=64 &&
      new Set(domain.map(row=>JSON.stringify(row))).size===domain.length,'expected distinct finite Boolean cases');
    const classify=cases?affectedCases:pathMode(ast)?affectedPaths:outcome;
    for (const row of surviving) row.id=classify(row,domain);
    if (data.markdown || history!==undefined) {
      // Recheck open edits from prior receipts before matching a new draft.
      // They stay mandatory while valid. Stale evidence blocks delivery.
      const raw=source.replace(/\r?\n$/,'').split(/\r?\n/);
      const known=new Set(edits.map(e=>identity(lines,e.edit,ast)));
      function include(tuple) {
        requireThat(list(tuple).length===6,'invalid threshold evidence');
        const key=identity(lines,tuple,ast);
        if (known.has(key)) return;
        requireThat(edits.length<64 && (edits.length+1)*inputs.length<=50000,'too many probes');
        const [line,from,to]=tuple;
        const pair=decisionEdits(raw,inputs,null,ast,[line-first,from,to]);
        const row={...pair,controls,tuple};
        requireThat(domain.some(args=>equal(args,tuple[3])),'outside domain');
        const {status}=replay(row,tuple);
        if (status==='caught') {
          row.id='supplement';
          excluded.push({id:row.id,edit:tuple.slice(0,3),status});
        } else {
          requireThat(status==='survives',status);
          row.id=classify(row,domain);
          surviving.push(row);
        }
        edits.push({...pair,id:row.id,edit:tuple.slice(0,3)});
        known.add(key);
      }
      if (history && typeof history==='object') {
        for (const tuples of Object.values(history)) for (const tuple of list(tuples)) include(tuple);
      }
      if (data.markdown) rendered(data.markdown,null,null,include,true);
    }
  }
  if (pathMode(ast)) {
    // A broad edit is supporting evidence when every affected route
    // already has an independent witness. Never infer a missing anchor.
    const prefix=ast.probes==='cases'?'cases:':'paths:';
    const anchors=new Set(surviving.map(row=>row.id));
    for (const row of surviving) {
      const paths=row.id.slice(prefix.length).split('|');
      if (paths.length>1 && paths.every(path=>anchors.has(prefix+path))) {
        row.id=prefix+paths[0];
      }
    }
  }
  // Only an explicitly enumerated integer range supports this comparison.
  // Keep the more specific group when a singleton duplicates one of its edits.
  const equivalents=[];
  if (range!==undefined && !pathMode(ast)) {
    const counts=new Map();
    for (const row of surviving) counts.set(row.id,(counts.get(row.id)??0)+1);
    const anchors=surviving.filter(row=>counts.get(row.id)>1);
    for (const row of surviving) {
      if (counts.get(row.id)!==1) continue;
      const matches=anchors.filter(other=>equal(row.tuple.slice(3),other.tuple.slice(3)) &&
        domain.every(args=>equal(compute(row.after,args),compute(other.after,args))));
      if (matches.length!==1) continue;
      equivalents.push({from:row.id,group:matches[0].id,edit:row.tuple.slice(0,3),matches:matches[0].tuple.slice(0,3)});
      row.id=matches[0].id;
    }
  }
  // Compare only after fresh discovery. A retained key alone can hide a lost edit.
  const retention=[];
  if (history!==undefined) {
    requireThat(history && typeof history==='object' && !Array.isArray(history),'expected prior groups');
    const legal=new Set(domain.map(args=>JSON.stringify(args)));
    const index=new Map(edits.map(e=>[JSON.stringify(e.edit),e]));
    let budget=50000;
    for (const [prior,tuples] of Object.entries(history)) {
      requireThat(list(tuples).length,'empty prior group');
      for (const tuple of tuples) {
        requireThat(list(tuple).length===6 && retention.length<128,'invalid prior evidence');
        const edit=tuple.slice(0,3), candidate=index.get(JSON.stringify(edit));
        let status='unknown edit';
        if (candidate && legal.has(JSON.stringify(tuple[3]))) {
          budget-=controls.length+1;
          requireThat(budget>=0,'too many retention probes');
          status=replay({...candidate,controls},tuple).status;
          const current=surviving.find(r=>equal(r.tuple.slice(0,3),edit));
          if (status==='survives' && current?.id!==prior) status='review grouping';
        } else if (candidate) status='outside domain';
        retention.push({prior,edit,status});
      }
    }
  }
  return {rows:surviving,lines,excluded,baseline,equivalents,retention,
    decisions:ast===undefined?undefined:[...new Set(edits.map(e=>e.id))]};
}

// Fixed labels with localized prose. Read the actual Markdown rather than a second,
// separately typed severity and evidence inventory.
function rendered(text,groups,normalize,collect,allowClean=false,compact) {
  const seen=new Set();
  const scores=[...string(text).matchAll(/^\*\*Health Score:\*\* (\d+)\/100 *$/gm)];
  const sections=text.split(/^## (?:Findings|Summary) *$/m);
  const header=sections[0];
  requireThat(/^\*\*Mode:\*\* Test Quality Review *$/m.test(header) &&
    /^\*\*Scope:\*\* +\S/m.test(header) && scores[0]?.index<header.length &&
    (text.match(/^\*\*Health Score:/gm)||[]).length===1,'expected test mode, scope and one header score');
  requireThat(![sections[0],sections.at(-1)].some(s=>/^\*\*\[?T[1-6]\b.*\((?:Critical|Warning|Suggestion)\)\*\* *$/m.test(s)),'finding outside Findings');
  requireThat(scores.length===1 && sections.length===3 && text.indexOf('## Findings')<text.indexOf('## Summary'),
    'expected one score, Findings and Summary');
  // Reject edits hidden in a correction outside the checked symptom.
  const tupleLike=/\[\s*-?\d+\s*,\s*"(?:[^"\\]|\\.)*"\s*,\s*"/;
  requireThat(!tupleLike.test(header) && !tupleLike.test(sections[2]),'counterexample outside Findings');
  if (['No findings.','未发现问题。','未發現問題。'].includes(sections[1].trim()) && allowClean) {
    requireThat(!groups?.size,'missing findings');
    return {report:[],score:Number(scores[0][1])};
  }
  const report=[];
  let tier;
  for (const line of sections[1].split('\n')) {
    const heading=line.match(/^### (?:🔴 |🟡 |🟢 )?(Critical|Warning|Suggestion) *$/);
    if (heading) { tier=heading[1]; continue; }
    requireThat(!line.startsWith('### '),
      'unsupported finding format: use ### Critical, ### Warning or ### Suggestion');
    const title=line.match(/^\*\*\[?(T[1-6])\]? .+ \((Critical|Warning|Suggestion)\)\*\* *$/);
    if (title) {
      requireThat(!tupleLike.test(line),'counterexample in title');
      requireThat(tier===title[2],'severity mismatch: expected ### '+title[2]+' before this finding');
      report.push({code:title[1],severity:tier.toLowerCase(),tuples:[],fields:[]});
      continue;
    }
    if (!line.trim() || line==='---') continue;
    const field=line.match(/^(?:\*\*)?(Symptom|Source|Consequence|Remedy):(?:\*\*)?\s*\S/);
    const entry=report.at(-1);
    requireThat(entry && field,'unsupported finding format');
    if (compact && field[1]==='Source') {
      const source=line.replace(/^(?:\*\*)?Source:(?:\*\*)?/, '').trim();
      requireThat(validCitation(source),'expected canonical book — principle in finding '+report.length);
    }
    entry.fields.push(field[1]);
    if (field[1]==='Symptom' && entry.code==='T5') {
      const outside=line.replace(/\x60([^\x60]*)\x60/g,(_,span)=>{
        requireThat(!/^\s*\[(?:placeholder|todo|\.\.\.)\]/i.test(span),'placeholder evidence');
        if (tupleLike.test(span)) entry.tuples.push(span);
        return '';
      });
      requireThat(!tupleLike.test(outside) && !outside.includes('\x60'),'expected inline counterexample');
    } else requireThat(!tupleLike.test(line),'counterexample outside T5 symptom');
  }
  requireThat(report.length,'missing findings');
  const entries=report.map(({fields,code,severity,tuples})=>{
    requireThat(fields.join()==='Symptom,Source,Consequence,Remedy','incomplete finding');
    if (code!=='T5') return {severity};
    requireThat(tuples.length,'missing T5 evidence');
    const parsed=tuples.map(t=>{
      requireThat(t.startsWith('[') && t.endsWith(']'),'copy exact inline JSON without padding or hidden prefixes');
      const tuple=JSON.parse(t);
      const [line,from,to,args,before,after]=list(tuple);
      requireThat(tuple.length===6 && integer(line)>0 && string(from).length &&
        string(to)!==from && !/[\r\n]/.test(from+to) && Array.isArray(args) &&
        !equal(before,after),'invalid rendered counterexample');
      const key=JSON.stringify(tuple);
      requireThat(!seen.has(key),'duplicate rendered counterexample');
      seen.add(key);
      collect?.(tuple);
      return tuple;
    });
    if (!groups) return {severity};
    const evidence=normalize ? normalize(parsed) : parsed;
    const match=[...groups].find(([,values])=>equal(values,evidence));
    requireThat(match && tuples.length,'unmatched T5 evidence');
    return {severity,id:match[0],tuples:normalize?evidence.map(t=>JSON.stringify(t)):tuples};
  });
  return {report:entries,codes:report.map(r=>r.code),score:Number(scores[0][1])};
}

// For unsupported expressions, check the template without implying a replay.
export function formatOnly(markdown,preset) {
  const {report,score}=rendered(markdown);
  const computed=scoreFindings(report,preset).score;
  return {replayed:false,findings:report.length,issues:score===computed?[]:[['expected score',computed]]};
}

export function check(data,{inventory=false}={}) {
  return inspect(data,false,undefined,false,inventory);
}

// Only accept another spelling of the very same source change. Reuse the
// generated expression pair and replay the actual input before matching.
function identity(lines,[line,from,to],ast) {
  const source=lines[line];
  requireThat(typeof source==='string' && source.includes(from) &&
    source.indexOf(from)===source.lastIndexOf(from),'unmatched T5 evidence');
  let changed=source.replace(from,()=>to);
  if (pathMode(ast) && ast.language==='typescript') {
    // Canonicalize only generated literal +/- one returns. Leave the guard,
    // delimiters and all other expressions intact. No finite-sample aliases.
    changed=changed.replace(/\breturn \((0|-?[1-9]\d{0,14})\) ([+-]) 1(;?)$/,
      (_,literal,op,end)=>'return '+(Number(literal)+(op==='+'?1:-1))+end);
  }
  return JSON.stringify([line,changed]);
}

function typedEvidence(rows,lines,domain,ast) {
  const legal=new Map(domain.map(args=>[JSON.stringify(args),args]));
  const edits=new Map();
  for (const [index,row] of rows.entries()) {
    const key=identity(lines,row.tuple,ast);
    edits.set(key,edits.has(key)?null:{index,row});
  }
  const used=new Set();
  return tuples=>tuples.map(tuple=>{
    const entry=edits.get(identity(lines,tuple,ast));
    requireThat(entry && !used.has(entry),'unmatched T5 evidence');
    used.add(entry);
    requireThat(equal(legal.get(JSON.stringify(tuple[3])),tuple[3]),'outside domain');
    const {status}=replay(entry.row,tuple);
    requireThat(status==='survives',status);
    return entry;
  }).sort((a,b)=>a.index-b.index).map(e=>e.row.tuple);
}

// The trusted host attests suite runs. Check literal lines before accepting
// a draft whose normalized evidence can fold alternate edit spellings.
function checkSuite(data,rows,reported) {
  fields(data.suite,['site','initial','evidence']);
  const {site,initial,evidence}=data.suite;
  requireThat(data.ast?.probes==='paths' && site?.line===data.first &&
    site.source===data.source.replace(/\r?\n$/,''),'expected one matching paths suite site');
  requireThat(list(initial).length,'expected initial suite inventory');
  const edits=new Map();
  for (const tuple of [...rows.map(row=>row.tuple),...reported])
    edits.set(JSON.stringify(tuple.slice(0,3)),tuple);
  const screen=screenPaths(site,initial,[...edits.values()],list(evidence));
  requireThat(screen.ready,'suite screen blocked: '+screen.blocked.length+
    ' unconfirmed edits, '+screen.unexplained.length+' unexplained removals');
}

function inspect(data,generated,normalize,allowClean=false,inventory=false,options={}) {
  if (Object.hasOwn(data,'source')) {
    fields(data,['source','first','ast','history','domain','range','product','controls','caller','previous','markdown','preset','compact','suite']);
    if (Object.hasOwn(data,'compact')) {
      fields(data.compact,['mapOpener']);
      if (Object.hasOwn(data.compact,'mapOpener')) validateOpener(data.compact.mapOpener);
      if (data.markdown!==undefined)
        requireThat(validMap(data.markdown,data.compact.mapOpener),'invalid Test Suite Map or opening line');
    }
    const {rows,lines,excluded,baseline,equivalents,retention,decisions}=discover(data);
    const previous=data.previous===undefined?[]:list(data.previous).map(key=>
      equivalents.find(e=>e.from===key)?.group??key);
    // No surviving edit alone cannot establish full protection. Require
    // a direct assertion with an independent scalar expectation on every input.
    const clean=data.ast && data.markdown && !rows.length && (() => {
      const {domain,controls}=prepare(data);
      const direct=new Set(controls.filter(c=>c.length===2 &&
        ['boolean','number'].includes(typeof c[1])).map(c=>JSON.stringify(c[0])));
      return domain.every(args=>direct.has(JSON.stringify(args)));
    })();
    const reported=[];
    const suite=Object.hasOwn(data,'suite');
    const options={compact:data.compact,collect:suite ? tuple=>reported.push(tuple) : undefined};
    const result=inspect({rows,lines,previous,markdown:data.markdown,preset:data.preset},true,
      data.ast && data.markdown ? typedEvidence(rows,lines,prepare(data).domain,data.ast) : undefined,Boolean(clean),inventory,options);
    if (suite) checkSuite(data,rows,reported);
    const pending=retention.filter(r=>!['survives','caught'].includes(r.status));
    if (pending.length) {
      result.issues.push(['recheck prior evidence',pending]);
      delete result.score;
    }
    return {baseline,...result,excluded,equivalents,decisions,
      ...(data.history===undefined?{}:{retention})};
  }
  fields(data,['rows','previous','report','score','preset','lines','markdown']);
  const anchored=Object.hasOwn(data,'lines');
  if (anchored) requireThat(data.lines && typeof data.lines==='object' && !Array.isArray(data.lines),
    'expected numbered source lines');
  const groups=new Map(), issues=[], seen=new Map();
  requireThat(list(data.rows).length || generated, 'empty replay: provide a witness and assertion controls');
  const results=data.rows.map((row,i)=>{
    fields(row,['id','tuple','before','after','controls']);
    const key=id(row.id);
    const result=replay(row,row.tuple);
    if (anchored) {
      const [line,from]=row.tuple;
      const source=data.lines[line];
      if (typeof source!=='string' || /[\r\n]/.test(source) || !source.includes(from) ||
          source.indexOf(from)!==source.lastIndexOf(from)) {
        issues.push([i,'missing or ambiguous source anchor']);
      }
    }
    if (result.status!=='survives') issues.push([i,result.status]);
    else {
      const edit=JSON.stringify(row.tuple.slice(0,3));
      if (seen.has(edit) && seen.get(edit)!==key) issues.push([i,'shared edit needs independent evidence']);
      seen.set(edit,key);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row.tuple);
    }
    return result;
  });
  const prior=new Set(list(data.previous===undefined?[]:data.previous).map(id));
  const lost=[...prior].filter(k=>!groups.has(k));
  const added=[...groups.keys()].filter(k=>!prior.has(k));
  if (lost.length) issues.push(['recheck missing behaviors',lost]);
  const output={results,groups:Object.fromEntries(groups),added,lost,issues};
  if (data.markdown!==undefined) {
    requireThat(anchored && !Object.hasOwn(data,'report') && !Object.hasOwn(data,'score'),'use numbered lines and Markdown alone');
    data={...data,...rendered(data.markdown,groups,normalize,options.collect,allowClean,options.compact)};
  }
  if (Object.hasOwn(data,'report')) {
    const remaining=new Map(groups);
    for (const finding of list(data.report)) {
      fields(finding,['id','severity','tuples']);
      if (Object.hasOwn(finding,'id')) {
        const key=id(finding.id);
        const tuples=list(finding.tuples).map(value=>{
          if (!anchored && Array.isArray(value)) return value;
          requireThat(typeof value==='string' && value.startsWith('[') && value.endsWith(']'),
            'copy exact inline JSON without padding or hidden prefixes');
          return JSON.parse(value);
        });
        if (!remaining.has(key) || !equal(remaining.get(key),tuples)) issues.push(['check finding',key]);
        remaining.delete(key);
      } else requireThat(!Object.hasOwn(finding,'tuples'),'missing behavior');
    }
    if (remaining.size) issues.push(['missing findings',[...remaining.keys()]]);
    const {score}=scoreFindings(data.report,data.preset);
    if (score!==data.score) issues.push(['expected score',score]);
    if (!issues.length) {
      output.score=score;
      if (inventory && data.markdown) {
        output.inventory=data.report.map(({id,severity},i)=>
          JSON.stringify([data.codes[i],id,severity])).sort();
      }
    }
  } else requireThat(!Object.hasOwn(data,'score'),'score requires report');
  return output;
}

if (process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    let input='';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      input+=chunk;
      requireThat(input.length<=65536,'input too long');
    }
    run(input,process.argv[2]);
  } catch (error) {
    console.error(error.message);
    process.exitCode=2;
  }
}

// Count source edits once even if multiple inputs expose the same change.
// Replay groups have no automatic mapping to obligations or repair counts.
export function replayCounts(groups) {
  const tuples=Object.values(groups).flat();
  const edits=new Set(tuples.map(tuple=>JSON.stringify(tuple.slice(0,3))));
  return {tuples:tuples.length,edits:edits.size,groups:Object.keys(groups).length};
}

// A partial suite can settle a named cutoff without proving full protection.
// Only generate edits from a literal JS arrow. Never execute project text.
function cutoffReplay(data) {
  fields(data,['cutoff','first','range','controls','preset','markdown']);
  const m=/^(?:export )?const [a-zA-Z_]\w* *= *([a-zA-Z_]\w*) *=> *(\1 *(>=|<=|>|<) *(-?(?:0|[1-9]\d*))) *;? *$/.exec(string(data.cutoff));
  requireThat(m && !/[\r\n]/.test(data.cutoff) && integer(data.first)>0,'unsupported cutoff source');
  const [,name,from,op,value]=m;
  const k=integer(Number(value));
  const [lo,hi]=list(data.range).map(integer);
  requireThat(data.range.length===2 && lo<k && k<hi,'expected interior cutoff');
  const controls=list(data.controls);
  requireThat(controls.length && controls.every(c=>list(c).length===2 &&
    list(c[0]).length===1 && integer(c[0][0])>=lo && c[0][0]<=hi &&
    typeof c[1]==='boolean'),'expected in-domain Boolean controls');
  const before=['order'+op,'$0',k];
  const rows=[], caught=[], endpoints=[];
  function probe(id,to,after,x) {
    const tuple=[data.first,from,to,[x],compute(before,[x]),compute(after,[x])];
    const row={id,tuple,before,after,controls};
    const {status}=replay(row,tuple);
    requireThat(['caught','survives'].includes(status),status);
    if (id==='endpoint') endpoints.push({tuple,status});
    else if (status==='caught') caught.push(to);
    else rows.push(row);
  }
  const accepts=x=>compute(before,[x]);
  const toggle=op.length===2?op[0]:op+'=';
  probe(String(k),name+' '+toggle+' '+k,['order'+toggle,'$0',k],k);
  for (const d of [-1,1]) {
    const x=accepts(k)!==accepts(k-d)?k:k+d;
    probe(String(x),name+' '+op+' '+(k+d),['order'+op,'$0',k+d],x);
  }
  for (const x of [lo,hi]) {
    const cmp=accepts(x)?'!==':'===';
    const condition=['order'+(x===lo?'<=':'>='),'$0',x];
    probe('endpoint',from+(accepts(x)?' && ':' || ')+name+' '+cmp+' '+x,
      ['if',condition,!accepts(x),before],x);
  }
  if (data.markdown!==undefined) {
    const header=string(data.markdown).split(/^## Findings *$/m)[0];
    requireThat(/^## Test Suite Map *$/m.test(header),'missing Test Suite Map');
  }
  const {groups,issues,score}=inspect({rows,lines:{[data.first]:data.cutoff},
    preset:data.preset,markdown:data.markdown},true,undefined,!rows.length);
  return {scope:'cutoff only',groups,caught,endpoints,issues,score};
}

function run(input,mode) {
  requireThat([undefined,'--final','--format','--block','--brief','--joint','--proposal'].includes(mode),'unknown mode');
  const joint=mode==='--joint';
  const brief=mode==='--brief';
  const block=joint || brief || mode==='--block';
  const final=mode==='--final';
  const split=input.indexOf('\n');
  const data=JSON.parse((block||final) && split>0 ? input.slice(0,split) : input);
  if (mode==='--proposal') {
    const {tuple,...config}=data;
    const result=verifyProposal(config,tuple);
    console.log(JSON.stringify(result));
    if (result.status!=='survives') process.exitCode=1;
    return;
  }
  if (block) {
    requireThat(split>0 && !Object.hasOwn(data,'source') && !Object.hasOwn(data,'markdown'),
      'expected configuration then literal source');
    const pieces=input.slice(split+1).split(/^---REPORT---\r?$/m);
    requireThat(pieces.length<=2,'duplicate report separator');
    const body=pieces[0].split(/^---BODY---\r?\n/m);
    requireThat(body.length<=2,'duplicate body separator');
    if (body.length===2) {
      const first=body[0].split('\n').length;
      requireThat(data.first===undefined || data.first===first,'source prefix disagrees with first');
      data.first=first;
    }
    data.source=body.at(-1);
    if (pieces.length===2) data.markdown=pieces[1].replace(/^\r?\n/,'');
  }
  const embedded=Object.hasOwn(data,'markdown');
  if (brief) requireThat(data.ast && !embedded,'--brief requires AST discovery without a report');
  if (joint) requireThat(embedded && data.markdown.trim(),'--joint requires ---REPORT--- and the full draft');
  if (final) {
    if (embedded) requireThat(split<0 || !input.slice(split+1).trim(),'unexpected text after report');
    else {
      requireThat(split>0,'expected configuration then Markdown');
      data.markdown=input.slice(split+1);
    }
  }
  if (Object.hasOwn(data,'cutoff')) {
    requireThat(final || (!mode && !embedded),'use --final for cutoff delivery');
    const result=cutoffReplay(data);
    if (result.issues.length) process.exitCode=1;
    else if (final) result.sha256=createHash('sha256').update(data.markdown.trim()).digest('hex');
    console.log(JSON.stringify(result));
    return;
  }
  const format=mode==='--format' || (final && !Object.hasOwn(data,'source') && !Object.hasOwn(data,'rows'));
  if (format) fields(data,['markdown','preset']);
  const result=format?formatOnly(data.markdown,data.preset):check(data);
  // A full source replay can also arrive as literal JSON on stdin.
  // Preserve its normal output and attest only the checked Markdown.
  if (data.source && data.markdown && !result.issues.length && Number.isInteger(result.score))
    result.sha256=createHash('sha256').update(data.markdown.trim()).digest('hex');
  if (joint && !result.issues.length) {
    requireThat(Number.isInteger(result.score),'missing checked score');
    const {sha256}=result;
    console.log(JSON.stringify({groups:result.groups,score:result.score,issues:[],sha256}));
  } else if (block && !embedded && (data.product!==undefined || data.ast!==undefined)) {
    const {baseline,groups,excluded,issues,lost,decisions,retention}=result;
    if (brief) {
      const excludedCounts={};
      for (const {status} of excluded) excludedCounts[status]=(excludedCounts[status]??0)+1;
      console.log(JSON.stringify({baseline,groups,counts:replayCounts(groups),excludedCounts,issues,lost,retention}));
    } else console.log(JSON.stringify({baseline,groups,excluded,issues,lost,decisions,retention}));
  } else console.log(JSON.stringify(result));
  if (result.issues.length) process.exitCode=1;
}
