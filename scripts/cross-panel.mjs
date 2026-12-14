import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { batches } from './group-panel.mjs';
import { allRecords } from './inventory-match.mjs';
import * as margin from './margin-design.mjs';
import * as path from './separator-design.mjs';
import { execute } from './margin-replay.mjs';
import { executePath, compare } from './cross-duty.mjs';
import { probes } from './cross-followup.mjs';

const datasets = [
  ['cross103-reports', '83fcbdb14bf84ee2e1eb361289c6cfd78cab851eb51d06b9a3c8ff0e206f70bf', 'blind', margin.request],
  ['cross103-assisted', '159ae130a779725f921928cb66690c4d8ac1cb0a048b11d3231e0ee6dc46bbf1', 'assisted', margin.assisted],
  ['path103-reports', 'de7689b804c30b5629a17e482738632bdb30bc5600605f57e3d4f3a4fc4f6523', 'path', path.request],
];

// Check the complete literal context on the claimed line. Strip only
// unchanged adjacent lines, preserving indentation on the changed line.
export function align(source, row, original) {
  if (row?.length !== 6) return row;
  const [line, args, ...fields] = row;
  const i = fields[0] === original ? 2 : 0;
  const before = fields[i], after = fields[i + 1];
  if (!before.includes('\n')) return row;
  const old = before.split('\n'), next = after.split('\n');
  const changed = old.flatMap((s, j) => s === next[j] ? [] : [j]);
  if (old.length !== next.length || changed.length !== 1) return row;
  const [j] = changed;
  const lines = source.split('\n');
  if (!lines[line - 1]?.trim() || lines[line - 1].trim() !== old[j].trim()) return row;
  const slice = lines.slice(line - 1 - j, line - 1 - j + old.length).join('\n');
  if (slice.split(before).length !== 2 || old[j].match(/^\s*/)[0] !== next[j].match(/^\s*/)[0]) return row;
  fields[i] = old[j].trim();
  fields[i + 1] = next[j].trim();
  return [line, args, ...fields];
}

function parse(data, index) {
  return batches(data, index, true, 1).map(batch => batch.map(f => {
    if (f.riskCode !== 'T5') return f;
    const text = f.symptom.replace(/` +(\[\d+,)/g, '`$1').replace(/\] +`/g, ']`');
    return { ...f, records: allRecords(0, text).map(r => r?.[1].length === 1 ? r : null) };
  }));
}

function run(parent, i, records) {
  const [source] = snapshot(parent, i === 2 ? path.projects[0] : margin.projects[i]);
  const extra = records.filter(Boolean).map(r => r[1]);
  if (i < 2) assert.deepEqual(margin.extract(source.content, !i).map(d => [d.line, d.name]), margin.duties[i]);
  const matrix = i === 2 ? executePath(parent, extra) : execute(parent, i, extra);
  const context = records.map(r => align(source.content, r,
    matrix.baseline[matrix.inputs.findIndex(([s]) => s === r?.[1][0])]));
  return { ...matrix, context };
}

export function panel(parent, dir) {
  const arms = datasets.map(([name, hash, key, prompt], i) => {
    const data = load(name, hash);
    const summaries = analyzeBlind(i === 2 ? path.projects : margin.projects, data, dir && join(dir, key), prompt);
    return { data, summaries, key };
  });
  const archive = parent ? null : load('cross103-observations', '3dcf4653a33604fbd0a3274416191d0772b45fac9de9bb6e881ca3653e29e94f');
  return [...margin.projects, ...path.projects].map(({ repo }, i) => {
    const design = i === 2 ? path : margin;
    const index = i === 2 ? 0 : i;
    const controls = (i === 2 ? arms.slice(2) : arms.slice(0, 2)).map(a =>
      ({ key: a.key, scores: a.summaries[index].scores, reports: parse(a.data, index) }));
    const records = controls.flatMap(c => c.reports.flat().flatMap(f => f.records));
    const matrix = parent ? run(parent, i, records) : archive[i];
    const { count, budget, context } = matrix;
    assert.equal(context.length, records.length);
    assert.equal(budget, design.grid().length);
    assert.equal(count, i === 2 ? 8 : 13);
    assert.deepEqual(matrix.inputs, [...design.grid(), ...probes(i), ...records.filter(Boolean).map(r => r[1])]);
    const primary = { ...matrix, rows: matrix.rows.slice(0, count) };
    const expanded = { ...matrix, budget: budget + probes(i).length };
    let k = 0;
    const results = controls.map(({ key, scores, reports }) => {
      const aligned = reports.map(batch => batch.map(f => ({ ...f, records: f.records.map(() => context[k++]) })));
      const frozen = compare(primary, design.oracle, aligned, scores);
      const followup = compare(expanded, design.oracle, aligned, scores);
      return { key, frozen, followup };
    });
    return { repo, results, matrix };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg] = process.argv.slice(2);
  if (mode === '--execute' && arg) console.log(JSON.stringify(panel(arg).map(r => r.matrix), null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(panel(undefined, arg).map(({ matrix, ...r }) => r), null, 2));
  }
}
