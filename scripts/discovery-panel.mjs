import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { assertionsFor, protection } from './duty-contrast.mjs';
import { load, reports, summarize, witness } from './equivalence-panel.mjs';
import { adjudicate, commonAssertions, contracted, fresh, parse, retrospective } from './grammar-panel.mjs';
import { observe } from './grammar-cases.mjs';
import { scopes, request, preservation } from './discovery-design.mjs';
import { grid, bind } from './discovery-grid.mjs';

const parsers = [parse, contracted, witness];

function probes(project, run, decode) {
  const matches = run.answer.matchAll(/^\s*(?:[-*] )?Probe O([1-9]\d*)[ :]+\x60(\[[^\n\x60]*\])\x60/gm);
  return Array.from(matches, ([, id, body]) => {
    const site = project.rows[Number(id) - 1];
    return { site, witnesses: [site && decode(project.entry, body, site)] };
  });
}

function observations(project, runs, decode) {
  const findings = reports(project, runs, decode, true);
  const maps = runs.map(r => probes(project, r, decode));
  const args = [...findings, ...maps].flat(1).flatMap(f => f.witnesses.filter(Boolean).map(w => w[0]));
  return { findings, maps, args };
}

async function execute(parent, p, index, inputs) {
  if (index < 2) return observe(parent, p, index, inputs);
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./discovery_chi.py', import.meta.url)), parent],
    { input: JSON.stringify(inputs), timeout: 180000, stdio: ['pipe', 'pipe', 'inherit'] }));
}

// Keep enough rows to replay every generated assertion, including common
// assertions and negative controls. Commit a digest of the exhaustive search.
function compact(matrix) {
  const { inputs, baseline, rows } = matrix;
  const positions = new Set(assertionsFor(matrix, inputs.length).assertions.map(a => a.position));
  for (const proof of commonAssertions(matrix).proofs) positions.add(inputs.indexOf(proof.args));
  for (const row of rows) {
    const first = Object.keys(row.delta)[0];
    if (first !== undefined) positions.add(Number(first));
  }
  return { count: inputs.length, digest: hash(JSON.stringify(matrix)), selected: [...positions].map(i => inputs[i]) };
}

export async function generate(parent) {
  const records = [];
  for (const [i, p] of scopes.entries()) {
    const source = snapshot(parent, p)[0].content;
    for (const { line, promise } of p.rows) assert.equal(source.split('\n')[line - 1].trim(), promise);
    const inputs = grid(p.entry, source);
    const exhaustive = await execute(parent, p, i, inputs);
    const record = compact(exhaustive);
    const replay = await execute(parent, p, i, record.selected);
    assert.deepEqual(commonAssertions(replay).unsupported, commonAssertions(exhaustive).unsupported);
    assert.deepEqual(protection(replay.rows, replay.inputs.length), protection(exhaustive.rows, inputs.length));
    records.push({ ...record, replay });
  }
  return records;
}

const unique = xs => [...new Set(xs)];
const dedup = args => unique(args.map(x => JSON.stringify(x))).map(x => JSON.parse(x));

function verified(entry, matrix, batch) {
  const claims = batch.flatMap(f => f.witnesses.map(w => adjudicate(entry, matrix, f.site, w)));
  return unique(claims.filter(c => c.status === 'verified').map(c => c.change));
}

export function analyze(summary, design, matrix, batch) {
  const { entry } = summary;
  const { replay, selected } = design;
  const budget = selected.length;
  assert.deepEqual(matrix.inputs, dedup([...selected, ...batch.args]));
  assert.deepEqual(replay.inputs, selected);
  assert.deepEqual(matrix.baseline.slice(0, budget), replay.baseline);
  assert.deepEqual(matrix.rows.map(row => ({ ...row,
    delta: Object.fromEntries(Object.entries(row.delta).filter(([i]) => Number(i) < budget)),
  })), replay.rows);
  const base = protection(replay.rows, budget);
  const score = summarize(summary, matrix, batch.findings, base, adjudicate);
  const auto = bind(scopes.find(p => p.entry === entry).rows, replay.rows);
  const changed = rows => rows.filter(r => !r.failures && Object.keys(r.delta).length).map(r => r.change);
  const generated = changed(auto);
  const available = changed(replay.rows);
  const uncovered = commonAssertions(replay).unsupported;
  const rounds = batch.findings.map((fs, i) => {
    const report = verified(entry, matrix, fs);
    const map = verified(entry, matrix, batch.maps[i]);
    return { report, map, mapOnly: map.filter(c => !report.includes(c)),
      missed: available.filter(c => !report.includes(c) && !map.includes(c)) };
  });
  const missed = available.filter(c => rounds.every(r => r.missed.includes(c)));
  const cover = assertionsFor(replay, budget);
  const positions = cover.assertions.map(a => a.position);
  const progression = [base.covered, ...positions.map((_, i) =>
    protection(replay.rows, budget, positions.slice(0, i + 1)).covered)];
  return { score, rounds, missed, generated, autoBlocked: auto.filter(r => r.failures).length,
    missedAfterGeneration: missed.filter(c => !generated.includes(c)),
    cover, progression, uncovered, arithmeticErrors: summary.arithmeticErrors,
    accepted: score.withinTarget && !uncovered.length && !summary.arithmeticErrors && !missed.length };
}

export const design = load('discovery96-grid', 'd2f7851a6661625514ad237f795ae0ed89e4ca799112161f13c9a93bbc870509');

// Re-execute every earlier input and require the same baseline, failures,
// location, replacement and per-input deltas before carrying a change forward.
export function history() {
  const ticks = load('grammar95-observations', 'd1f12721d0e700dfa605c979b4a8a8176ddd6bdb3835292abb521673cdcd1ad3')[0];
  const [clamp] = load('grammar95-paired-observations', 'eb8f0b2bab0755d8334158780ee295c3a921495616c18b929ac57db8540be8e2');
  const [chi] = load('semantic94-observations', 'f4f50936c6ad818ab79f6108ecf9700336c5247688b0e7c28cbf350d31a16e29');
  const [extra] = load('grammar95-extra', 'ae0608cc30f60aece8b17bc2ffdf67688e4bcd002dc5ac3c89e37e2712b0ec0b');
  return [ticks, clamp, { ...chi, rows: [...chi.rows, ...extra.rows] }];
}

export async function retain(parent) {
  for (const [i, m] of history().entries()) {
    assert.deepEqual(await execute(parent, scopes[i], i, m.inputs), m);
  }
}

// Historical credit belongs only to verified edits on the identical revision.
// A missing rediscovery remains visible even when the archive can restore it.
export function reconcile(previous, current) {
  const before = previous.expanded;
  const { score } = current;
  assert.equal(before.entry, score.entry);
  assert.deepEqual(before.base, score.base);
  const prior = before.verified;
  const retained = unique([...prior, ...score.verified]);
  const assisted = unique([...retained, ...current.rounds.flatMap(r => r.map), ...current.generated]);
  return {
    prior, notRediscovered: prior.filter(c => !score.verified.includes(c)),
    novel: score.verified.filter(c => !prior.includes(c)), retained, assisted,
    stillMissing: current.missedAfterGeneration.filter(c => !prior.includes(c)),
    earlierSpread: before.spread, earlierResidual: before.residualSpread,
  };
}

export async function evaluateRuns(projects, data, dir, ask, parent, archived) {
  const summaries = analyzeBlind(projects, data, dir, ask, { retainIncomplete: true });
  const batches = projects.map((p, i) => observations(p, data.runs.filter(r => r.index === i), parsers[i]));
  const matrices = parent ? await Promise.all(projects.map((p, i) =>
    execute(parent, p, i, dedup([...design[i].selected, ...batches[i].args])))) :
    archived();
  const results = summaries.map((summary, i) => analyze(summary, design[i], matrices[i], batches[i]));
  const identity = ({ delta, ...row }) => row;
  for (const [i, old] of history().slice(0, projects.length).entries()) {
    assert.deepEqual(matrices[i].rows.map(identity), old.rows.map(identity));
    assert.equal(unique(old.rows.map(row => row.change)).length, old.rows.length);
  }
  return { results, matrices };
}

export async function panel({ parent, dir, data, characterize = false } = {}) {
  const projects = characterize ? scopes.slice(0, 1) : scopes;
  if (data) assert.ok(parent && dir);
  data ??= characterize ? load('discovery96-character', 'bcc7cfffdf75778f0291dae67fcc386292a4166350de9be9aa435e555945499f') : load('discovery96-reports', 'a3844ab8f10cbe097290eb677d7ff8f0ad6159b9f4c137a4126c97137e5049d7');
  const { results, matrices } = await evaluateRuns(projects, data, dir, characterize ? preservation : request,
    parent, () => characterize ? load('discovery96-preserved', 'c141626ce681fda5b5f205f1b2916a82899d16700f898cf1cea33e40d0d31700') : load('discovery96-observations', '688fd31189803c37d3023205472f73a2d453186f7cbd452b1fa0e2ec18270270'));
  const prior = [(await fresh()).results[0], (await fresh({ paired: true })).results[0], retrospective()[0]];
  for (const [i, result] of results.entries()) result.history = reconcile(prior[i], result);
  return { results, matrices };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const characterize = args[0] === '--characterize';
  if (characterize) args.shift();
  const [mode, arg, option] = args;
  if (mode === '--discover') await collect(arg, option, false, characterize ? scopes.slice(0, 1) : scopes, characterize ? preservation : request);
  else if (mode === '--grid' && arg) {
    assert.deepEqual(await generate(arg), design);
    await retain(arg);
    console.log('Generated probes and all historical matrices match.');
  } else if (mode === '--execute' && arg) {
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = await panel({ parent: arg, dir: option, data, characterize });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify((await panel({ dir: arg, characterize })).results, null, 2));
  }
}
