import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collect } from './cross-language.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { maps, projects, request, assisted, grids, variants } from './ast-design.mjs';
import { compile, evaluate, compare, reports } from './ast-consensus.mjs';
import { challenges } from './ast-challenge.mjs';
import { execute } from './ast-execute.mjs';

// Exploratory boundary stress. This can invalidate a claimed equivalence
// but never contributes a new hit to the frozen recall denominator.
export function stress(i) {
  if (!i) return [5400000, 9000000, 171000000].flatMap(n => [-1, 1, 2, 3, 4].map(d => [n + d]));
  if (i === 1) return [0, 1, 2, 6, 7].flatMap(n => [1, 2, 4, 6, 7, 8].map(m => [n, m]));
  return [2, 3, 7, 11].flatMap(b => [b ** 5, -(b ** 4), (b + 1) * b, 10 * b].map(n => [n, b]));
}

function check(matrix, i, extra) {
  assert.deepEqual(matrix.inputs, [...grids[i], ...extra, ...stress(i)]);
  assert.equal(matrix.budget, grids[i].length);
  assert.deepEqual(matrix.rows.map(({ failures, delta, ...edit }) => {
    assert.ok(failures === 0 || failures === 1);
    for (const [k, value] of Object.entries(delta)) {
      assert.ok(Object.hasOwn(matrix.inputs, k) && value !== matrix.baseline[k]);
    }
    return edit;
  }), variants(maps[i]));
  const n = matrix.budget + extra.length;
  const primary = compile({ ...matrix, inputs: matrix.inputs.slice(0, n), baseline: matrix.baseline.slice(0, n) }, i);
  const challenge = compile(matrix, i);
  assert.deepEqual(primary.duties.map(d => d.signature), challenge.duties.map(d => d.signature));
  return { primary, splits: challenge.duties.filter(d => d.disagreements.length).map(d => ({
    line: d.line, family: d.family, inputs: d.disagreements.map(k => matrix.inputs[k]),
  })) };
}

// A later edit can support a proposed assertion but cannot retroactively
// change the primary score, discovery count or identity.
function revisit(matrix, i, primary, batches, rows) {
  assert.deepEqual(rows.map(({ failures, delta, ...r }) => r), challenges(maps[i]));
  const expanded = compile({ ...matrix, rows, budget: matrix.inputs.length }, i);
  return batches.map(batch => batch.map(round => round.flatMap(f => f.probes.map(probe => {
    const status = primary.verify(probe).status;
    if (!['unmatched', 'caught only'].includes(status)) return status;
    return expanded.verify(probe).id ? 'follow-up only' : status;
  }))));
}

export function rerunChallenges(parent) {
  const archive = observations();
  return archive.map((m, i) => {
    const replay = execute(parent, i, m.inputs.slice(m.budget), process.env.BROOKS_TEST_TYPESCRIPT, true);
    assert.deepEqual(replay.baseline, m.baseline);
    return replay.rows;
  });
}

const observations = () => load('ast104-observations', '54d7e33fe1b0a89cad73aa186c1652053725a1808d93fd400b658cf1c0d31aec');

export function panel(parent, dir, fresh = false) {
  if (fresh) assert.ok(parent && dir);
  const extraRows = fresh ? null : load('ast104-challenge', 'f06b16c74092bf0b4a820d8746c4fc4251d824362af79fbee9c79c674987c9e1');
  const arms = [
    ['ast104-reports', '508d9cf658fb7e59300989c342c3deb2daae8d04bdc460ea684bf156a43729db', 'blind', request],
    ['ast104-assisted', 'db16c591d59230ba914714fc6ecf59dbdd5f8953ec3b9fe2b4a1c41b40c2313c', 'assisted', assisted],
  ].map(([file, hash, key, prompt]) => {
    const data = fresh ? JSON.parse(readFileSync(join(dir, key, 'reports.json'), 'utf8')) : load(file, hash);
    return { data, summaries: analyzeBlind(projects, data, dir && join(dir, key), prompt) };
  });
  const archive = parent ? null : observations();
  return projects.map(({ repo }, i) => {
    const batches = arms.map(a => reports(a.data, i));
    const extra = batches.flat(2).flatMap(f => f.probes.filter(Boolean).map(r => r[1]));
    const matrix = parent ? execute(parent, i, [...extra, ...stress(i)], process.env.BROOKS_TEST_TYPESCRIPT) : archive[i];
    const { primary, splits } = check(matrix, i, extra);
    const [base, guided] = batches.map((batch, j) => evaluate(primary, batch, arms[j].summaries[i].scores));
    const result = compare(primary, base, guided);
    const followup = fresh ? null : revisit(matrix, i, primary, batches, extraRows[i]);
    return { repo, matrix, ...result, splits, followup, accepted: result.accepted && !splits.length,
      conflicts: primary.conflicts.map(k => matrix.inputs[k]), unresolved: primary.unresolved };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, dir, arg, arm] = process.argv.slice(2);
  if (mode === '--discover' && dir && arg) {
    assert.ok(['blind', 'assisted'].includes(arm));
    await collect(dir, arg, false, projects, arm === 'blind' ? request : assisted);
  } else if (mode === '--compare' && dir && arg) {
    console.log(JSON.stringify(panel(dir, arg, true), null, 2));
  } else if (mode === '--challenge' && dir) console.log(JSON.stringify(rerunChallenges(dir), null, 2));
  else if (mode === '--execute' && dir) console.log(JSON.stringify(panel(dir).map(r => r.matrix), null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && dir));
    console.log(JSON.stringify(panel(undefined, dir).map(({ matrix, ...r }) => r), null, 2));
  }
}
