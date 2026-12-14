import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { load, panel, prompt, reports, summarize, witness } from './equivalence-panel.mjs';
import { classify, protection } from './duty-contrast.mjs';
import { resolve } from './equivalence.mjs';
import { fixed, observe } from './grammar-cases.mjs';

const projects = load('grammar95-projects', 'c2e5baf45429548df30f541c630322f21b66d3a71bd114cb97122f205a1449e1');

const numeric = n => Number.isFinite(n) && Math.abs(n) <= 1e6 && !Object.is(n, -0);
export function parse(entry, value, site, symptom = '') {
  if (value.length > 4096 || !site) return null;
  let row;
  try { row = JSON.parse(value); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 5 || !Array.isArray(row[0])) return null;
  const [args, a, b, c, d] = row;
  const output = n => numeric(n) || (entry === 'mathClamp' && n === 'RangeError');
  if (entry === 'tickStep') {
    if (args.length !== 3 || !args.every(numeric) || args[0] === args[1] || args[2] <= 0) return null;
  } else {
    const options = args[1];
    if (entry !== 'mathClamp' || args.length !== 2 || !numeric(args[0]) || !options ||
        typeof options !== 'object' || Array.isArray(options) || !Object.entries(options).every(([key, n]) =>
          ['min', 'max', 'minimum', 'maximum'].includes(key) && numeric(n))) return null;
  }
  if (output(c) && output(d)) row = [args, c, d, a, b];
  if (row[3] === 'before' && row[4] === 'after') {
    const pairs = [...symptom.matchAll(/\breplace (?:the unique (?:substring )?)?`([^`\n]+)` with `([^`\n]+)`/gi)];
    if (pairs.length !== 1) return null;
    row = [args, a, b, pairs[0][1], pairs[0][2]];
  }
  const [, original, changed, before, after] = row;
  return output(original) && output(changed) && original !== changed &&
    [before, after].every(s => typeof s === 'string' && !/[\r\n\u2028\u2029]/.test(s)) &&
    before && before !== after && site.promise.split(before).length === 2 ? row : null;
}

// Only pinned JS expressions over primitive locals. Preserve token boundaries,
// grouping, evaluation order and the distinction between || and ??.
function key(entry, line) {
  if (entry === 'simple_html_strip') {
    // A negated class cannot cross the delimiter. Only the first > can
    // complete the match, so greediness cannot change the chosen end.
    return line.replace('<!--[^>]*-->', '<!--[^>]*?-->');
  }
  if (!['remap', 'tickStep', 'mathClamp'].includes(entry)) return line;
  const tokens = line.match(/[a-zA-Z_]\w*|\d+(?:\.\d+)?|\|\|=|\?\?=|\|\||&&|\+\+|--|!==|===|>=|<=|[^ \t]/g);
  if (!tokens || /[\r\n\u2028\u2029]/.test(line)) return null;
  let text = tokens.join(' ').replace(/ ;$/, '');
  // Local parameters have no getters or setters.
  text = text.replace(/^(\w+) = \1 \|\| (\w+)$/, '$1 ||= $2');
  return text.replace(/^if \( (\w+) (<|<=) (\w+) \) \{$/,
    (_, a, op, b) => 'if ( ' + b + ' ' + (op === '<' ? '>' : '>=') + ' ' + a + ' ) {');
}

export function adjudicate(entry, matrix, site, claim) {
  const prior = resolve(entry, matrix, site, claim);
  if (!site || prior.status !== 'unbound') return prior;
  const [args, a, b, before, after] = claim;
  const parts = site.promise.split(before);
  if (parts.length !== 2) return prior;
  const target = key(entry, parts[0] + after + parts[1]);
  if (!target) return prior;
  const rows = matrix.rows.filter(r => r.line === site.line && key(entry, r.replacement) === target);
  if (rows.length !== 1) return prior;
  const hit = classify(matrix, site, [args, a, b, site.promise, rows[0].replacement]);
  return hit.change ? { ...hit, equivalent: true } : prior;
}

// A single exact assertion must distinguish the original from every
// surviving edit in a proposed group. Pairwise overlap is insufficient.
export function commonAssertions(matrix) {
  const proofs = [], unsupported = [];
  for (const group of new Set(matrix.rows.map(row => row.group))) {
    const rows = matrix.rows.filter(row => row.group === group && !row.failures);
    if (rows.length < 2) continue;
    const index = matrix.inputs.findIndex((_, i) =>
      rows.every(row => Object.hasOwn(row.delta, i) && row.delta[i] !== matrix.baseline[i]));
    if (index < 0) unsupported.push(group);
    else proofs.push({ group, args: matrix.inputs[index], expected: matrix.baseline[index],
      changes: rows.map(row => row.change) });
  }
  return { proofs, unsupported };
}

// Compare adjudicators on the SAME expanded denominator. The original
// primary score is reported separately because its inventory is smaller.
function compare(summary, batches, matrix, budget, previous) {
  const primary = { ...matrix, rows: matrix.rows.filter(r => !r.challenge) };
  const first = previous ?? summarize(summary, primary, batches, protection(primary.rows, budget), adjudicate);
  const base = protection(matrix.rows, matrix.inputs.length);
  const control = summarize(summary, primary, batches, base);
  const expanded = summarize(summary, matrix, batches, base, adjudicate);
  for (const change of first.verified) assert.ok(expanded.verified.includes(change));
  const rounds = batches.map(batch => {
    const groups = new Set(), verified = new Set(), blocked = new Set();
    for (const { site, witnesses } of batch) {
      for (const w of witnesses) {
        const prior = resolve(summary.entry, primary, site, w);
        const next = adjudicate(summary.entry, matrix, site, w);
        if (prior.change) {
          assert.equal(next.change, prior.change);
          assert.equal(next.status, prior.status);
        }
        if (next.status === 'blocked') blocked.add(next.change);
        if (next.status === 'verified') {
          groups.add(next.group);
          verified.add(next.change);
        }
      }
    }
    return { groups: [...groups].sort(), verified: [...verified], blocked: [...blocked] };
  });
  const evidence = commonAssertions(matrix);
  const duties = rounds.map(r => r.groups);
  const missing = base.gaps.filter(group => !duties.some(round => round.includes(group)));
  const arithmeticErrors = summary.arithmeticErrors ?? 0;
  return { primary: first, control, expanded, rounds, duties, missing, evidence, arithmeticErrors,
    accepted: expanded.withinTarget && !evidence.unsupported.length && !arithmeticErrors };
}

export function retrospective() {
  const { matrices, results } = panel();
  const old = load('semantic94-projects', 'ab8bed7df97aa4762c4a40d527c949c689e421da19ad0947cc4a4cb0acdb6fa0');
  const data = load('semantic94-reports', '5b843b0f902f39a21d1d97f54534e0561329fda5082925f97e93296a989246ea');
  const extra = load('grammar95-extra', 'ae0608cc30f60aece8b17bc2ffdf67688e4bcd002dc5ac3c89e37e2712b0ec0b');
  const summaries = analyzeBlind(old, data, undefined, prompt, { retainIncomplete: true });
  return matrices.map((m, i) => {
    assert.deepEqual(extra[i].inputs, m.inputs);
    assert.deepEqual(extra[i].baseline, m.baseline);
    const batches = reports(old[i], data.runs.filter(r => r.index === i), witness);
    const matrix = { ...m, rows: [...m.rows, ...extra[i].rows.map(r => ({ ...r, challenge: true }))] };
    return compare(summaries[i], batches, matrix, undefined, results[i]);
  });
}

const pairedProjects = load('grammar95-paired-projects', '074e99a738a92121974f9bfa24c40f4c1e182ace22cf9cc58926287a3eef0b16');

function validOptions(options) {
  const modern = 'min' in options || 'max' in options;
  const legacy = 'minimum' in options || 'maximum' in options;
  return modern !== legacy;
}

export function contracted(...args) {
  const row = parse(...args);
  return row && validOptions(row[0][1]) ? row : null;
}

export async function fresh({ parent, dir, paired = false, data } = {}) {
  const scopes = paired ? pairedProjects : projects;
  if (data) assert.ok(parent && dir);
  data ??= paired ? load('grammar95-paired-reports', '73a584e34c801639fd29b8530edb64664cd282b129c11ccaf532184064d0d526') : load('grammar95-reports', '80b291d3a84504a58400857ec5606ed8e16f0c6aafbe6b33d32bc1074c33bee4');
  const summaries = analyzeBlind(scopes, data, dir, prompt, { retainIncomplete: true });
  const batches = scopes.map((p, i) => reports(p, data.runs.filter(r => r.index === i), paired ? contracted : parse, true));
  const probes = paired ? [fixed[1].filter(([, opts]) => validOptions(opts))] : fixed;
  const inputs = batches.map((batch, i) => {
    const extra = batch.flatMap(report => report.flatMap(f => f.witnesses.filter(Boolean).map(w => w[0])));
    return [...new Set([...probes[i], ...extra].map(x => JSON.stringify(x)))].map(x => JSON.parse(x));
  });
  const matrices = parent ? await Promise.all(scopes.map((p, i) => observe(parent, p, paired ? 1 : i, inputs[i]))) :
    paired ? load('grammar95-paired-observations', 'eb8f0b2bab0755d8334158780ee295c3a921495616c18b929ac57db8540be8e2') : load('grammar95-observations', 'd1f12721d0e700dfa605c979b4a8a8176ddd6bdb3835292abb521673cdcd1ad3');
  assert.deepEqual(matrices.map(m => m.inputs), inputs);
  const results = matrices.map((m, i) => {
    const result = compare(summaries[i], batches[i], m, probes[i].length);
    if (!paired && scopes[i].entry === 'mathClamp') {
      result.exclusion = 'Ambiguous options contract';
      result.accepted = false;
    }
    return result;
  });
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option, trace] = process.argv.slice(2);
  if (mode === '--discover' || mode === '--discover-paired') {
    await collect(arg, option, false, mode === '--discover' ? projects : pairedProjects, prompt);
  } else if (mode === '--execute' && arg) {
    const paired = option === '--paired';
    const dir = paired ? trace : option;
    const data = dir ? JSON.parse(readFileSync(dir + '/reports.json')) : undefined;
    const replay = await fresh({ parent: arg, paired, dir, data });
    console.log(JSON.stringify(dir ? replay : replay.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg && option));
    console.log(JSON.stringify([...retrospective(), ...(await fresh({ dir: arg })).results,
      ...(await fresh({ dir: option, paired: true })).results], null, 2));
  }
}
