// Retrospective only. Keep the original experiment and shipped scorer intact.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence } from './evidence-score.mjs';
import { spaced, tokens, inventory as now, data as nowData } from './gate116-ledger.mjs';
import { summarizeBatches, inventory as stats, data as statsData } from './gate115-ledger.mjs';
import { data as imageData } from './gate118-ledger.mjs';
import * as round from './gate115-design.mjs';
import * as between from './gate116-design.mjs';
import * as multiply from './gate118-design.mjs';
import { panel as statsPanel } from './gate115-panel.mjs';
import { panel as nowPanel } from './gate116-panel.mjs';
import { observations, goPlan, replay, normalize, followUp } from './rounds119.mjs';
import { sensitivity } from './go121.mjs';
import { parseReport } from './report-parse.mjs';
import { measure, edits, checkBuildFailures } from './go122-edits.mjs';

const extra = load('go122-data','89dc8c30b4c9d62c561397d70c42f0b21fdb035ace839b0d4913a12acb6a3245');
const designs = [round, between, multiply];
const valid = [
  v => Array.isArray(v) && v.length === 2 && (Number.isFinite(v[0]) || v[0] === 'NaN') && typeof v[1] === 'boolean',
  v => typeof v === 'boolean',
  Number.isInteger,
];

// Preserve Go's contiguous bit-clear operator. Refuse other caret uses.
function goTokens(line) {
  if (line.includes('__bitclear__') || line.replaceAll('&^','').includes('^')) return null;
  return tokens(line.replaceAll('&^',' __bitclear__ '));
}

// Round has one unchanged division suffix. Keep that suffix literal.
function roundTokens(line) {
  const suffix = ' / precision, nil';
  if (!line.endsWith(suffix)) return tokens(line);
  const head = tokens(line.slice(0,-suffix.length));
  return head && head + suffix;
}

export function inventory(i) {
  const base = designs[i];
  const rows = [...[statsData,nowData,imageData][i][0].rows,
    ...(i === 2 ? observations.rows : []), ...extra[i]];
  const labels = [...base.labels[0]];
  if (i === 0) labels.push('finite error');
  if (i === 2) labels.push('operand fidelity');
  const plan = buildInventory(0,{rows},{...base, labels:[labels], valid:valid[i],
    rules:[[...base.rules[0], ...edits[i]]], rejectCaught:true});
  const checked = adjacentEvidence(spaced(plan,rows,[roundTokens,tokens,goTokens][i]));
  if (i !== 1) return checked;
  return {...checked, verify(span) {
    const result = checked.verify(span);
    if (result.status !== 'unknown') return result;
    const [line,from,to] = JSON.parse(span);
    if (line === 246 && to === 'true' && edits[1].some(([,target]) => from === target))
      return {status:'build failed', rejected:true};
    return result;
  }};
}

// Bind abbreviated witnesses to the preceding verified edit only. Never grant
// credit for an isolated array, an ambiguous output, or a failed recheck.
export function bind(plan,i,finding) {
  if (finding.riskCode !== 'T5') return finding;
  let anchor;
  const spans = /`([^\n`]+)`|(\[[^\[\]\n`]+\]),? (?:which |similarly )?chang(?:es|ing) from `(\[[^\n`]+\])` to `(\[[^\n`]+\])`/g;
  const symptom = normalize(finding).symptom.replace(spans,(span,body,input,before,after) => {
    if (input) {
      if (anchor && i === 0) {
        let fields;
        try { fields = [input,before,after].map(v => JSON.parse(v)); } catch { return span; }
        const next = JSON.stringify([...anchor.slice(0,3),...fields]);
        if (plan.verify(next).status === 'verified') return '`' + next + '`';
      }
      return span;
    }
    if (!/^\s*\[/.test(body)) return span;
    let tuple;
    try { tuple = JSON.parse(body); } catch { anchor = null; return span; }
    if (tuple.length === 6) {
      anchor = plan.verify(body).status === 'verified' ? tuple : null;
      return span;
    }
    if (anchor && i === 1 && tuple.length === 3 && tuple.every(Number.isInteger)) {
      const next = JSON.stringify([...anchor.slice(0,3),tuple,...anchor.slice(4)]);
      if (plan.verify(next).status === 'verified') return '`' + next + '`';
    }
    return span;
  });
  return {...finding,symptom};
}

// Old class hashes include the old inventory. Recheck every old representative
// in the expanded scope before comparing IDs. Never seed direct discovery.
export function migrate(old, plan, ids) {
  return [...new Set(ids.map(id => {
    const witnesses = old.witnesses.filter(w => w.id === id);
    assert.ok(witnesses.length);
    const mapped = witnesses.map(w => {
      const result = plan.verify(JSON.stringify(w.example));
      assert.equal(result.status,'verified');
      return result.id;
    });
    assert.equal(new Set(mapped).size,1);
    return mapped[0];
  }))];
}

export function panel() {
  const prior = [statsPanel()[0],nowPanel()[0]].map(p => [...p.baseline.union,...p.candidate.union]);
  prior.push(replay(observations)[0].flatMap(a => a.at(-1).cumulative.classes));
  const sources = [
    load('go121-reports','8b8a0129d2780b5b0f2d80570152950851fa28287868355cb01a0e3ce61ba939'),
    load('go121-assisted','04170ce42a908d854bab67b9358db0b35d59e6e6077c3d7ee5ce2c4d8cc85de6'),
  ];
  return [stats(0),now(0),goPlan(observations)].map((old,i) => {
    const plan = inventory(i);
    const historical = migrate(old,plan,prior[i]);
    const arms = sources.map(source => {
      const batches = source.runs.filter(r => r.index === i).map(r => {
        const report = parseReport(r.answer,{mode:'test'});
        assert.ok(report.valid);
        return report.findings.map(f => bind(plan,i,f));
      });
      const summary = summarizeBatches(plan,batches);
      const missing = historical.filter(id => !summary.union.includes(id));
      const verifiedConflicts = summary.conflicts.filter(([a,b]) =>
        summary.rounds[a-1].direct.classes.join() !== summary.rounds[b-1].direct.classes.join());
      return {...summary, verifiedConflicts, orders:sensitivity(plan,batches), followUp:followUp(plan,{missing}),
        missedByRound:summary.rounds.map(r => historical.filter(id => !r.direct.classes.includes(id)))};
    });
    return {repo:designs[i].projects[0].repo,historical,arms};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2]) {
    checkBuildFailures(process.argv[2]);
    // The frozen JSON wire format treats negative zero as zero.
    assert.equal(JSON.stringify(measure(process.argv[2])),JSON.stringify(extra));
  }
  console.log(JSON.stringify(panel(),null,2));
}
