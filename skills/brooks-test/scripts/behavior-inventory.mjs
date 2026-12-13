// Turn source maps into repeatable review questions before opening the tests.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sha = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const probes = new Map([
  ...['If', 'IfExp', 'filter', 'While', 'For'].map(k => [k, 'true vs false']),
  ...['And', 'Or', '&&', '||'].map(k => [k, 'force this term to decide the result']),
  ['case', 'select vs skip'], ['default', 'unmatched alternative'],
  ['iterate', 'zero vs one vs repeated passes'],
  ['catch', 'matching vs nonmatching failure'],
  ['Return', 'returned value and state'], ['Raise', 'error and prior state'],
  ['Yield', 'emitted sequence'], ['YieldFrom', 'delegated sequence'],
  ['update', 'retain prior value vs update'], ['AugAssign', 'retain prior value vs update'],
  ['send', 'delivered value and order'], ['Call', 'argument, result or omitted effect'],
  ...['Break', 'Continue', 'break', 'continue', 'fallthrough', 'goto'].map(k => [k, 'next reachable effect']),
]);

export function inventory(maps) {
  assert.ok(Array.isArray(maps) && maps.length);
  const sources = [], rows = [], ids = new Set();
  for (const file of [...maps].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)) {
    assert.ok(typeof file.path === 'string' && file.path.trim() && sha(file.digest) &&
      file.path !== sources.at(-1)?.[0] && Array.isArray(file.sites), 'Invalid or repeated source');
    sources.push([file.path, file.digest]);
    for (const site of file.sites) {
      const { id, line, end, scope, kind, text } = site;
      assert.ok(sha(id) && !ids.has(id) && Number.isSafeInteger(line) && line > 0 &&
        Number.isSafeInteger(end) && end >= line && typeof scope === 'string' && scope &&
        typeof text === 'string' && text && probes.has(kind), 'Invalid or repeated site');
      ids.add(id);
      rows.push({ id, path: file.path, scope, line, end, kind, text, probe: probes.get(kind) });
    }
  }
  assert.ok(rows.length, 'No reviewable source sites');
  return { digest: hash([sources, rows]), sources, rows };
}

export function verifyInventory(plan) {
  assert.ok(plan.rows.length && new Set(plan.rows.map(row => row.id)).size === plan.rows.length);
  assert.equal(plan.digest, hash([plan.sources, plan.rows]), 'Inventory changed');
}

// Numbering is local to a frozen inventory. A completed row can still be uncertain.
export function coverage(plan, report) {
  verifyInventory(plan);
  assert.deepEqual(report.split(/\r?\n/).map(s => s.trim()).filter(s => s.startsWith('Inventory ')),
    ['Inventory ' + plan.digest], 'Stale or absent report binding');
  const decisions = new Map();
  for (const [, number, status, evidence] of report.matchAll(/^B([1-9]\d*) (protected|gap|unknown|internal) (\S[^\n]*)$/gm)) {
    const row = plan.rows[Number(number) - 1];
    assert.ok(row && !decisions.has(row.id), 'Unknown or repeated behavior');
    decisions.set(row.id, { status, evidence });
  }
  const remaining = plan.rows.filter(row => !decisions.has(row.id) || decisions.get(row.id).status === 'unknown');
  return { digest: plan.digest, decisions: Object.fromEntries(decisions), remaining: remaining.map(row => row.id) };
}

// A shared disposition is evidence of consistency only. No row carries points.
export function revisit(plan, reports) {
  assert.ok(reports.length >= 2 && new Set(reports.map(hash)).size === reports.length,
    'Expected distinct reports');
  const runs = reports.map(report => coverage(plan, report));
  const queue = [];
  let agreed = 0;
  for (const row of plan.rows) {
    const observations = runs.map(run => run.decisions[row.id] ?? null);
    const statuses = new Set(observations.map(o => o?.status));
    if (statuses.size === 1 && !statuses.has('unknown') && !statuses.has(undefined)) agreed++;
    else queue.push({ row, observations });
  }
  return { digest: plan.digest, agreed, queue };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, ...paths] = process.argv.slice(2);
  const plan = inventory(JSON.parse(readFileSync(file, 'utf8')));
  const reports = paths.map(path => readFileSync(path, 'utf8'));
  const result = reports.length > 1 ? revisit(plan, reports)
    : reports.length ? coverage(plan, reports[0]) : plan;
  console.log(JSON.stringify(result, null, 2));
  if (result.remaining?.length || result.queue?.length) process.exitCode = 1;
}
