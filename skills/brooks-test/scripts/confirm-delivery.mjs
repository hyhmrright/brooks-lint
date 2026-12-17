import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { prepareDelivery } from './joint-gate.mjs';

const calculator=fileURLToPath(new URL('./check-witness.mjs',import.meta.url));

// The host captures successful source calculator results directly.
// Never accept a digest or score supplied in the reviewer's prose.
export function confirmDelivery(gate,markdown,checks) {
  return confirmReceipt(gate(markdown),checks);
}

function confirmReceipt(receipt,checks) {
  if (!receipt.accepted) return receipt;
  const matched=checks.some(check=>check?.sha256===receipt.sha256 &&
    check.score===receipt.score && Array.isArray(check.issues) && check.issues.length===0);
  if (matched) return receipt;
  const {markdown:withheld,...audit}=receipt;
  return {...audit,accepted:false,issues:['rerun joint replay on the exact final Markdown']};
}

// Bind each session to an independent host replay. A second CLI pass can
// recover a changed draft, but never counts as interactive success.
export function strictDelivery(config,lock) {
  const snapshot=JSON.parse(JSON.stringify(config));
  const gate=prepareDelivery(snapshot,lock);
  return (markdown,checks)=>{
    const host=gate(markdown);
    if (!host.accepted) return {...host,interactive:false,recovered:false};
    const compatible=checks.filter(c=>c?.score===host.score &&
      typeof c.sha256==='string' && /^[a-f0-9]{64}$/.test(c.sha256) && Array.isArray(c.issues) && !c.issues.length &&
      isDeepStrictEqual(c.groups,host.groups));
    const receipt=confirmReceipt(host,compatible);
    if (receipt.accepted) return {...receipt,interactive:true,recovered:false};
    const withheld={...receipt,interactive:false,recovered:false};
    if (!compatible.length) return withheld;
    try {
      const result=JSON.parse(execFileSync(process.execPath,[calculator],{
        input:JSON.stringify({...snapshot,markdown}),encoding:'utf8',timeout:30000
      }));
      if (isDeepStrictEqual(result.groups,host.groups)) {
        const retry=confirmReceipt(host,[result]);
        if (retry.accepted) return {...retry,interactive:false,recovered:true};
      }
    } catch {
      return {...withheld,issues:['independent calculator retry failed']};
    }
    return withheld;
  };
}
