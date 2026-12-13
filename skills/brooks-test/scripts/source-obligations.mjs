// Freeze guard and extremum sites before observing test outcomes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { decisionCoverage } from './decision-coverage.mjs';
import { fingerprint } from './portable-obligations.mjs';
import { generate } from './portable-probes.mjs';

export function sourcePlan(path, source, entry, compiler, boundaries = false) {
  const plan = generate(path, source, entry, compiler, true);
  const guards = plan.edits.filter(e => e.kind === 'branch');
  const operators = generate(path, source, entry, compiler).edits;
  const edits = [...guards];
  for (const e of operators) {
    if (boundaries && ['<', '>'].includes(e.op) && e.replacement === e.op + '=') {
      const site = enclosingGuard(guards, e);
      if (site) edits.push({ ...e, kind: 'boundary' });
    }
    if (['Math.min', 'Math.max'].includes(e.op)) edits.push({ ...e, kind: 'extremum' });
  }
  plan.edits = edits.sort((a, b) => a.start - b.start);
  assert.ok(edits.length, 'No supported decisions');
  return plan;
}

function enclosingGuard(edits, edit) {
  const end = e => e.start + Buffer.byteLength(e.op);
  return edits.filter(e => e.kind === 'branch' && e.start <= edit.start && end(e) >= end(edit))
    .sort((a, b) => end(a) - a.start - (end(b) - b.start))[0];
}

// Site identity survives edit reordering. Separate decisions can share a line.
export function sourceDecisions(plan) {
  const decisions = {};
  for (const [i, edit] of plan.edits.entries()) {
    const site = edit.kind === 'boundary' ? enclosingGuard(plan.edits, edit) : edit;
    assert.ok(site && ['branch', 'extremum'].includes(site.kind));
    const label = JSON.stringify([plan.source, plan.entry, site.start, site.kind, site.op]);
    (decisions[label] ??= []).push(i);
  }
  return decisions;
}

export function sourceCoverage(run, pin) {
  assert.equal(fingerprint(run), pin, 'Evidence drift');
  const partition = { scope: pin, decisions: sourceDecisions(run.plan) };
  return decisionCoverage(run, partition, fingerprint([run, partition]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, path, entry, compiler] = process.argv.slice(2);
  const content = readFileSync(path, 'utf8');
  if (mode === '--score') {
    const result = sourceCoverage(JSON.parse(content), entry);
    console.log(JSON.stringify(result, null, 2));
    if (result.rate === null) process.exitCode = 1;
  } else {
    assert.ok(['--plan', '--boundaries'].includes(mode));
    const plan = sourcePlan(path, content, entry, compiler, mode === '--boundaries');
    console.log(JSON.stringify({ plan, decisions: sourceDecisions(plan) }, null, 2));
  }
}
