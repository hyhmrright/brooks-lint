// The host supplies the reviewed configuration separately from untrusted Markdown.
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check } from './check-witness.mjs';

const hash=text=>createHash('sha256').update(text).digest('hex');

export function deliveryGate(config) {
  const frozen=JSON.stringify(config);
  if (!config?.source || frozen.length>65536 || Object.hasOwn(config,'markdown'))
    throw Error('expected bounded source replay configuration without Markdown');
  const configuration=hash(frozen);
  return markdown=>{
    if (typeof markdown!=='string' || !markdown.trim() || markdown.length>65536)
      throw Error('expected bounded final Markdown');
    const receipt={configuration,sha256:hash(markdown)};
    try {
      const {groups,score,issues}=check({...JSON.parse(frozen),markdown});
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
    const {markdown,...receipt}=deliveryGate(JSON.parse(input.slice(0,split)))(input.slice(split+1));
    console.error(JSON.stringify(receipt));
    if (receipt.accepted) process.stdout.write(markdown);
    else process.exitCode=1;
  } catch (error) {
    console.error(error.message);
    process.exitCode=2;
  }
}
