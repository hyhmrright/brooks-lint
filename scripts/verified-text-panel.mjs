import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { analyze, check } from './text-panel.mjs';
import { projects, request, systematic } from './probe-design.mjs';
import { execute } from './probe-replay.mjs';

export function witness(index, symptom) {
  // Template literals can contain backticks inside a JSON string.
  const match = /^`(\[.*?\])`(?=\s|$)/.exec(symptom.slice(0, 4098));
  if (!match) return null;
  let row;
  try { row = JSON.parse(match[1]); } catch {
    // Markdown sometimes escapes template delimiters inside the span.
    try { row = JSON.parse(match[1].replaceAll('\\`', '`')); } catch { return null; }
  }
  if (!Array.isArray(row) || ![4, 6].includes(row.length)) return null;
  const [line, args, ...fields] = row;
  const text = x => typeof x === 'string' && x.length <= 256 && !/[\uD800-\uDFFF]/u.test(x);
  if (!Number.isSafeInteger(line) || line < 1 || !Array.isArray(args) ||
      !args.every(text) || !fields.every(text)) return null;
  if (index === 0 && args.length <= 4) return row;
  if (index === 1 && [1, 2].includes(args.length) && args[0].trim() && !args[1]?.includes('\\')) return row;
  if (index === 2 && args.length === 2) return row;
  return null;
}

export function records(index, symptom) {
  // parseReport folds bullet lines into a single symptom.
  const spans = [...symptom.matchAll(/`\[\s*\d+\s*,\s*\[/g)];
  return spans.length ? spans.map(m => witness(index, symptom.slice(m.index))) : [null];
}

// A unique output on this grid can guide review but cannot prove which
// edit the report intended. Never feed such inferences into raw recall.
export function reconcile(matrix, batches, raw) {
  const inventory = matrix.rows.filter(r => !r.failures &&
    Object.keys(r.delta).some(k => Number(k) < matrix.budget)).map(r => r.change);
  const rounds = batches.map(batch => {
    const verified = new Set(), candidates = new Set(), identities = [];
    for (const { severity, riskCode, symptom, records } of batch) {
      const claims = [];
      for (const row of records) {
        const claim = check(matrix, row?.length === 6 ? row : null);
        if (claim.status === 'verified') {
          verified.add(claim.change);
          claims.push(claim.change);
          continue;
        }
        claims.push([claim.status, symptom]);
        if (row?.length !== 4 || row[2] === row[3]) continue;
        const [line, args, old, next] = row;
        const k = matrix.inputs.findIndex(a => JSON.stringify(a) === JSON.stringify(args));
        if (k < 0 || matrix.baseline[k] !== old) continue;
        const matches = matrix.rows.filter(r => r.line === line && r.delta[k] === next);
        if (matches.length === 1 && inventory.includes(matches[0].change)) candidates.add(matches[0].change);
      }
      identities.push(JSON.stringify([severity, riskCode, claims.sort()]));
    }
    return { verified: [...verified], candidates: [...candidates].filter(c => !verified.has(c)),
      sourceOnly: inventory.filter(c => !verified.has(c)), identities: identities.sort() };
  });
  return { inventory, rounds, conflicts: collisions(rounds, raw) };
}

export function collisions(rounds, scores) {
  const conflicts = [];
  rounds.forEach((round, i) => {
    for (let j = 0; j < i; j++) {
      if (Number.isFinite(scores[i]) && scores[i] === scores[j] &&
        JSON.stringify(round.identities) !== JSON.stringify(rounds[j].identities)) conflicts.push([j + 1, i + 1]);
    }
  });
  return conflicts;
}

// Compare arms only on a shared execution matrix. Carry an edit at most
// once, with its original round numbers, without changing either score.
export function history(inventory, rounds) {
  const seen = new Map();
  return rounds.map(({ verified }, i) => {
    const current = new Set(verified);
    const carried = [...seen.keys()].filter(c => !current.has(c));
    const fresh = [...current].filter(c => !seen.has(c));
    for (const change of current) {
      assert.ok(inventory.includes(change));
      if (!seen.has(change)) seen.set(change, i + 1);
    }
    return { fresh, carried, firstSeen: Object.fromEntries(seen),
      generatedOnly: inventory.filter(c => !seen.has(c)) };
  });
}

export function batchesFor(data, i) {
  return data.runs.filter(r => r.index === i).map(r =>
    parseReport(r.answer, { mode: 'test' }).findings.map(({ severity, riskCode, symptom }) => ({
      severity, riskCode, symptom, records: riskCode === 'T5' ? records(i, symptom) : [null],
    })));
}

// Check structured examples anywhere in the report independently. An
// example outside a scored symptom is evidence of observation only.
export function examples(index, answer) {
  return [...answer.matchAll(/`\[\s*\d+\s*,\s*\[/g)]
    .map(m => witness(index, answer.slice(m.index))).filter(row => row?.length === 6);
}

// Check the original output independently of the mutation catalogue.
// Both output-first and edit-first records occur in archived reports.
export function contradictsBaseline(matrix, record) {
  if (record?.length !== 6) return false;
  const k = matrix.inputs.findIndex(args => JSON.stringify(args) === JSON.stringify(record[1]));
  assert.ok(k >= 0);
  return matrix.baseline[k] !== record[2] && matrix.baseline[k] !== record[4];
}

export function evaluate(summary, matrix, batches, spans) {
  const result = analyze(summary, matrix, batches.map(batch => batch.map(({ severity, records }) =>
    ({ severity, rows: records.map(row => row?.length === 6 ? row : null) }))));
  const evidence = reconcile(matrix, batches, result.raw);
  assert.deepEqual(evidence.rounds.map(r => r.verified.sort()), result.signatures.signatures.map(s => [...s.edits].sort()));
  const observations = spans.map((rows, j) => {
    const confirmed = rows.map(row => check(matrix, row)).filter(c => c.status === 'verified');
    const observed = [...new Set(confirmed.map(c => c.change))].sort();
    const outside = observed.filter(c => !evidence.rounds[j].verified.includes(c));
    return { observed, outside };
  });
  const observationConflicts = collisions(observations.map(o => ({ identities: o.observed })), result.raw);
  const baselineConflicts = batches.map(batch => batch.flatMap(f => f.records)
    .filter(record => contradictsBaseline(matrix, record)));
  return { ...result, evidence, observations, observationConflicts, baselineConflicts,
    normalizedConflicts: collisions(evidence.rounds, result.scores.scores) };
}

export function panel(parent, dir) {
  const data = load('probe99-reports', '74c5302c3ebea7fa49f28df7723c52e606845bebd3ce8a045245102019469018');
  const second = load('probe99-systematic', '6e46b7a62a4898c66016213df432fbf6c67323707ddce5be2fd434414fb58f94');
  assert.equal(second.model, data.model);
  const traces = [...data.runs, ...second.runs].map(r => r.trace_sha256);
  assert.equal(new Set(traces).size, traces.length);
  const summaries = [data, second].map((arm, j) =>
    analyzeBlind(projects, arm, dir && dir + (j ? '/systematic' : '/blind'),
      j ? systematic : request, { retainIncomplete: true }));
  const archive = parent ? null : load('probe99-observations', '0ae6fc73297397d00e834abbb2452f95e7550d42bc3dadd86d33dba4cf3d30e9');
  const matrices = [];
  const results = projects.map((p, i) => {
    const arms = [data, second].map(arm => batchesFor(arm, i));
    const spans = [data, second].map(arm => arm.runs.filter(r => r.index === i).map(r => examples(i, r.answer)));
    const extra = arms.flat(2).flatMap(f => f.records.filter(Boolean).map(row => row[1]));
    extra.push(...spans.flat(2).map(row => row[1]));
    const matrix = parent ? execute(parent, i, extra) : archive[i];
    matrices.push(matrix);
    const [blind, checklist] = arms.map((batches, j) => evaluate(summaries[j][i], matrix, batches, spans[j]));
    const rounds = [...blind.evidence.rounds, ...checklist.evidence.rounds];
    return { entry: p.entry, blind, checklist, history: history(blind.evidence.inventory, rounds),
      conflicts: collisions(rounds, [...blind.raw, ...checklist.raw]) };
  });
  return { matrices, results, traces, model: data.model, archives: [data, second] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, arg, model] = process.argv;
  if (mode === '--discover' || mode === '--systematic') {
    await collect(arg, model, false, projects, mode === '--discover' ? request : systematic);
  } else if (mode === '--execute' && arg) console.log(JSON.stringify(panel(arg).matrices, null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(panel(undefined, arg).results, null, 2));
  }
}
