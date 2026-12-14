import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { assertionsFor, classify, protection } from './duty-contrast.mjs';
import { normalized } from './equivalence.mjs';
import { audit } from './entry-panel.mjs';
import { projects, request, located, sites } from './text-design.mjs';
import { replay } from './text-replay.mjs';

export function decode(entry, symptom) {
  const body = /^`(\[[^\n`]+\])`/.exec(symptom)?.[1];
  if (!body || body.length > 4096) return null;
  let row;
  try { row = JSON.parse(body); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 6) return null;
  const [line, args, ...fields] = row;
  const text = s => typeof s === 'string' && s.length <= 256;
  if (!Number.isSafeInteger(line) || line < 1 || !Array.isArray(args) || !fields.every(text)) return null;
  if (entry === 'dedent and stripIndent') {
    if (args.length !== 2 || !['dedent', 'stripIndent'].includes(args[0]) || !text(args[1])) return null;
  } else if (!text(args[0]) || !(args.length === 1 ||
    (entry === 'normalize' && args.length === 2 && typeof args[1] === 'boolean'))) return null;
  return row;
}

// A few reports put the edit first. Accept only a unique interpretation
// supported by both the full statement and the two observed outputs.
export function check(matrix, row) {
  const unsupported = { status: 'unsupported' };
  if (!row) return unsupported;
  const [line, args, a, b, c, d] = row;
  const site = matrix.rows.find(r => r.line === line);
  if (!site) return unsupported;
  const matches = [[a, b, c, d], [c, d, a, b]].filter(([old, next, before]) => old !== next && before)
    .map(fields => classify(matrix, site, [args, ...fields])).filter(r => r.change);
  if (matches.length !== 1) return unsupported;
  const [match] = matches;
  const edit = matrix.rows.find(r => r.change === match.change);
  // A report may expose a previously unobserved change. Keep it pending
  // for a future grid instead of silently changing the denominator.
  if (match.status === 'verified' && !Object.keys(edit.delta).some(k => Number(k) < matrix.budget)) {
    return { status: 'outside grid' };
  }
  return match;
}

function consistency(matrix, rounds, scores, arithmeticErrors) {
  const reports = rounds.map(r => r.findings.flatMap(f =>
    f.claims.filter(c => c.status === 'verified').map(c => c.change)));
  const raw = rounds.map(r => r.raw);
  const observed = matrix.rows.filter(r => Object.keys(r.delta).some(k => Number(k) < matrix.budget));
  const signatures = audit(observed, reports, raw);
  const adjusted = audit(observed, reports, scores.scores);
  const spread = raw.every(Number.isFinite) ? Math.max(...raw) - Math.min(...raw) : null;
  const blocked = rounds.map(r => r.findings.filter(f => f.claims.some(c => c.status === 'blocked')).length);
  const changed = !scores.sameEvidence;
  const complete = !signatures.missed.length && !changed && !blocked.some(Boolean) &&
    !scores.unresolved.some(Boolean) && !arithmeticErrors && scores.complete && spread !== null;
  const accepted = complete && spread <= 5 && scores.withinTarget;
  return { raw, spread, signatures, normalizedCollisions: adjusted.collisions, blocked, changed, complete, accepted };
}

export function analyze(summary, matrix, batches) {
  const base = protection(matrix.rows, matrix.budget);
  const rounds = batches.map((batch, i) => ({
    raw: summary.scores[i].computed,
    findings: batch.map(({ severity, row, rows = [row] }) => ({ severity, claims: rows.map(r => check(matrix, r)) })),
  }));
  const scores = normalized(base, rounds);
  const cover = assertionsFor(matrix, matrix.budget);
  const strengthened = protection(matrix.rows, matrix.budget, cover.assertions.map(a => a.position));
  return { ...summary, reports: summary.scores, base, scores, cover, strengthened,
    ...consistency(matrix, rounds, scores, summary.arithmeticErrors) };
}

export function panel({ parent, dir, data, positions = false, followup = false } = {}) {
  assert.ok(!(positions && followup));
  if (data) assert.ok(parent && dir);
  data ??= positions ? load('text98-located', '514ec36d87eb8559afd53c1c0223ace72a68854e0b9e40ed69b5f286740e0ab2') :
    load('text98-reports', 'c70cbde14b93339577505909bab9724f0fc875a2fcc8660842f15b0235e81e4c');
  const summaries = analyzeBlind(projects, data, dir, positions ? located : request, { retainIncomplete: true });
  const archive = parent ? null :
    followup ? load('text98-followup', '61c2ba1ac8ae690c8f135d177d3929f45dbddc5b4665ec86d4cd400e41596b0a') :
    positions ? load('text98-positions', '81c5708f9f636f6a1abfba341da1b18d2b0e719df393c145fcf18879827530df') :
    load('text98-observations', '8f0f581e92e60b44d25cc13db0686fffe1a9d7405e722493644f9b8b695d3e74');
  const matrices = [];
  const results = summaries.map((summary, i) => {
    const batches = data.runs.filter(r => r.index === i).map(r =>
      parseReport(r.answer, { mode: 'test' }).findings.map(f => ({
        severity: f.severity, row: f.riskCode === 'T5' ? decode(summary.entry, f.symptom) : null,
      })));
    const extra = batches.flat().filter(f => f.row).map(f => f.row[1]);
    const m = parent ? replay(parent, i, extra, followup) : archive[i];
    if (!followup) assert.deepEqual([...new Set(m.rows.map(r => r.line))], sites[i]);
    matrices.push(m);
    return analyze(summary, m, batches);
  });
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const positions = args[0] === '--located', followup = args[0] === '--followup';
  if (positions || followup) args.shift();
  const [mode, arg, option] = args;
  if (mode === '--discover') await collect(arg, option, false, projects, positions ? located : request);
  else if (mode === '--execute' && arg) {
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = panel({ parent: arg, dir: option, data, positions, followup });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(panel({ dir: arg, positions, followup }).results, null, 2));
  }
}
