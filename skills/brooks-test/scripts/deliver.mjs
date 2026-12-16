// The host supplies the reviewed configuration separately from untrusted Markdown.
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check, verifyProposal } from './check-witness.mjs';

const hash=text=>createHash('sha256').update(text).digest('hex');

// Diagnostic only. Never promote a rejected draft on the strength of
// individual examples, even when all of them survive.
function auditExamples(config,markdown) {
  const examples=[];
  for (const [,span] of markdown.matchAll(/`(\s*\[\s*\d+\s*,\s*"[^\n`]*)`/g)) {
    if (examples.length===64) return {examples,truncated:true};
    let tuple;
    try { tuple=JSON.parse(span); }
    catch { examples.push({status:'malformed'}); continue; }
    try {
      const {status,outputs,behavior}=verifyProposal(config,tuple,{fingerprint:true});
      examples.push({status,outputs,behavior});
    } catch {
      examples.push({status:'unverified'});
    }
  }
  return {examples,truncated:false};
}

export function deliveryGate(config,{audit=false}={}) {
  const frozen=JSON.stringify(config);
  if (!config?.source || frozen.length>65536 || Object.hasOwn(config,'markdown'))
    throw Error('expected bounded source replay configuration without Markdown');
  const configuration=hash(frozen);
  return markdown=>{
    if (typeof markdown!=='string' || !markdown.trim() || markdown.length>65536)
      throw Error('expected bounded final Markdown');
    const receipt={configuration,sha256:hash(markdown)};
    const inputs=JSON.parse(frozen);
    if (audit && inputs.ast) receipt.proposals=auditExamples(inputs,markdown);
    try {
      const {groups,score,issues}=check({...inputs,markdown});
      if (issues.length || !Number.isInteger(score)) return {...receipt,accepted:false,issues};
      return {...receipt,accepted:true,score,groups,markdown};
    } catch (error) {
      return {...receipt,accepted:false,issues:[error.message]};
    }
  };
}

if (process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    let input='';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      input+=chunk;
      if (input.length>131073) throw Error('input too long');
    }
    const split=input.indexOf('\n');
    if (split<1) throw Error('expected compact configuration followed by Markdown');
    const {markdown,...receipt}=deliveryGate(JSON.parse(input.slice(0,split)),{audit:true})(input.slice(split+1));
    console.error(JSON.stringify(receipt));
    if (receipt.accepted) process.stdout.write(markdown);
    else process.exitCode=1;
  } catch (error) {
    console.error(error.message);
    process.exitCode=2;
  }
}
