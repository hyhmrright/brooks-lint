import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { projects, labels, rules, domain, oracle, request } from './retain123-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { holdouts } from './evidence-holdout.mjs';
import { summarizeBatches } from './gate115-ledger.mjs';
import { sensitivity } from './go121.mjs';
import { normalize } from './rounds119.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';

const native = load('retain123-native','af6a40131dc9e9733be848c044be534d749175b8378baa24e322d6bf16d40136');
export function inventory(i) {
  const valid = v => i ? Array.isArray(v) && v.every(b => Number.isInteger(b) && b>=0 && b<=255)
    : typeof v === 'string';
  return buildInventory(i,native[i],{projects,labels,rules,domain,oracle,valid,rejectCaught:true});
}

export function panel(dir) {
  const data = load('retain123-reports','d404e0efb60e05d10558ef72e3bd64d44958f3e3b2a2d204727765ccc15636a0');
  assert.equal(data.model,'gpt-6.1-terra');
  const checks = analyzeBlind(projects,data,dir && join(dir,'blind'),request,{retainIncomplete:true});
  return checks.map((check,i) => {
    if (check.spread === null) return {check,passed:false};
    const plan = inventory(i);
    const batches = data.runs.filter(r => r.index === i)
      .map(r => parseReport(r.answer,{mode:'test'}).findings.map(normalize));
    const summary = summarizeBatches(plan,batches);
    const folds = holdouts(plan,batches);
    folds.forEach((f,k) => assert.deepEqual(f.direct,summary.rounds[k].direct));
    const orders = sensitivity(plan,batches);
    const catalog = new Set(plan.witnesses.map(w=>w.id)).size;
    const passed = !check.arithmeticErrors && check.spread<=5 && summary.consistent &&
      !summary.pending && !summary.rejected.length && summary.spread !== null &&
      summary.spread<=5 && catalog>0 &&
      summary.union.length === catalog &&
      orders.every(o => o.consistent && o.spread !== null && o.spread<=5 &&
        !o.missing.some(Boolean) && !o.invalidated.some(Boolean));
    return {check,catalog,summary,folds,orders,passed};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(panel(process.argv[2]),null,2));
