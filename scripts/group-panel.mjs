import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { allRecords } from './inventory-match.mjs';
import { panel } from './inventory-panel.mjs';
import { projects, request } from './group-design.mjs';
import { execute } from './group-replay.mjs';
import { groupRound, compareRounds } from './evidence-groups.mjs';

export function batches(data, index, fresh, arity = index ? 1 : 2) {
  return data.runs.filter(r => r.index === index).map(r => {
    const report = parseReport(r.answer, { mode: 'test' });
    assert.ok(report.valid);
    return report.findings.map(f => {
      const records = f.riskCode === 'T5' ? allRecords(fresh ? 0 : index, f.symptom) : [null];
      return { ...f, records: records.map(row =>
        fresh && row?.[1].length !== arity ? null : row) };
    });
  });
}

export function previous() {
  const { results, matrices } = panel();
  const data = load('inventory100-reports', '656ecb02e2ed737144a90df264f7fbf45e6bbd84369456fafc4346c1e727dfbf');
  return results.map(({ entry, decisions, arms }, i) => {
    const rounds = batches(data, i, false).map(batch => groupRound(matrices[i], decisions, batch));
    const result = compareRounds(decisions, rounds, arms[2].arithmeticErrors);
    assert.deepEqual(result.raw, arms[2].raw);
    assert.deepEqual(result.rounds.map(r => r.hits),
      arms[2].expandedHits.map(h => h.filter(c => result.supported.includes(c)).sort()));
    return { entry, ...result, observationConflicts: arms[2].observationConflicts };
  });
}

export function contracts(matrix, index) {
  return matrix.rows.filter(r => !r.failures).map(({ line, change, group, delta }) => {
    const exploratory = group === 'follow-up';
    const reason = index ? 'repeated entity left encoded' : 'replacement altered';
    for (let k = 0; k < matrix.budget; k++) {
      if (!Object.hasOwn(delta, k)) continue;
      const [s, repl] = matrix.inputs[k];
      const expected = index ? ({ '&#39;&#39;': "''", '&quot;&quot;': '""', '&amp;&amp;': '&&' })[s] :
        s.replace(/�+/gu, () => repl);
      if (typeof expected === 'string' && matrix.baseline[k] === expected && delta[k] !== expected) {
        return { change, group: String(line), reason, position: k, exploratory };
      }
    }
    return { change, group: String(line), reason: null };
  });
}

export function fresh(parent, dir) {
  const data = load('groups101-reports', 'ffbce219747ac57d054791113eed011aa8f0167bf3feacb535fdf6e5beb3d241');
  const summaries = analyzeBlind(projects, data, dir, request);
  const archive = parent ? null : load('groups101-observations', '4f42790bed8bc169832185646a38b2538f4eb9308e3b63fc5a3687f024683346');
  const matrices = [];
  const results = projects.map(({ entry }, i) => {
    const reports = batches(data, i, true);
    const extra = reports.flat().flatMap(f => f.records.filter(Boolean).map(row => row[1]));
    const matrix = parent ? execute(parent, i, extra) : archive[i];
    matrices.push(matrix);
    const decisions = contracts(matrix, i);
    const rounds = reports.map(batch => groupRound(matrix, decisions, batch));
    const result = compareRounds(decisions, rounds, summaries[i].arithmeticErrors);
    assert.deepEqual(result.raw, summaries[i].scores.map(s => s.computed));
    return { entry, ...result, decisions, reported: summaries[i].scores.map(s => s.reported) };
  });
  return { results, matrices };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover' && arg) await collect(arg, model, false, projects, request);
  else if (mode === '--execute' && arg) console.log(JSON.stringify(fresh(arg).matrices, null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify([...previous(), ...fresh(undefined, arg).results], null, 2));
  }
}
