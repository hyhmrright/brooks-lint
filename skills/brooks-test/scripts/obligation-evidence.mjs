import assert from 'node:assert/strict';
import { candidates } from './alias-transfer.mjs';

const rules = ['up', 'down', 'towardZero', 'awayFromZero', 'toNearestOrEven', 'toNearestOrAwayFromZero'];
const prototypes = ['plain', 'null', 'rooted', 'class', 'foreign'];
const placements = proto => ['rooted', 'class'].includes(proto) ? ['own', 'inherited'] : ['own'];
const numeric = v => v === '-0' || (Number.isFinite(v) && !Object.is(v, -0));

// These domains are independent of the reports and never enter discovery.
export function sweep(entry, tables, expanded = false) {
  if (entry === 'ForAttempt') {
    const points = [];
    for (const low of [-1, 0, 10, 200]) for (const high of [-1, 0, 100])
      for (const factor of [-1, 0, 0.5, 1.75, 2]) for (const attempt of [0, 1, 1.5, 2, 8, 64])
        points.push([low, high, factor, attempt]);
    if (expanded) {
      for (const low of [1, 2, 100000000]) for (const high of [0, 2, 10000000000])
        for (const factor of [0.5, 1, 2]) for (const n of [1, 3, 7, 30]) points.push([low, high, factor, n]);
    }
    return points;
  }
  if (entry === 'splitByCase') {
    const words = ['', 'aB', 'ABc', 'AB', 'a1B', 'A1b', '1A', '1b', 'a.b', '-a', 'a-', 'a--b', 'a_b', 'a/b'];
    if (expanded) words.push('ABcDEf', 'ABcD');
    const extra = expanded ? [['a', ['ab']], ['a1', ['1']], ['aB', ['B']]] : [];
    return extra.concat(words.flatMap(w => [[w], [w, []], [w, ['-']]]));
  }
  if (entry === 'capacityPool') {
    const costs = [0, 1, 2, 3, 5, 10];
    return [-2, -1, 0, 1, 3, 10].flatMap(n => costs.flatMap(a => costs.map(b => [n, a, b])));
  }
  if (entry === 'isPlainObject') {
    return ['plain', 'null', 'class'].flatMap(proto => [true, false].flatMap(iterator =>
      [null, '', 'Module', 'module', 'MODULE', 'Object'].map(tag => [proto, iterator, tag])));
  }
  if (entry === 'symbolObject') {
    return prototypes.flatMap(proto => placements(proto).flatMap(place =>
      [null, true, false].flatMap(iterator => [null, '', 'Object', 'Module', 'module', 'ModuleX']
        .map(tag => [proto, iterator, tag, place]))));
  }
  if (entry === 'ApproxEqual') {
    const pairs = [[1, 0], [3, -1], [0, 0], [0, 1], [-1e-15, 1], [1e-15, 1],
      ...[1, 1.5, 2, 3].map(x => [0, x * 1e-15])];
    return pairs.flatMap(a => pairs.map(b => [...a, ...b]));
  }
  if (entry === 'roundTo') {
    return rules.flatMap(rule => [-2, -1, 0, 1, 2].flatMap(p =>
      ['-0', -155, -2.5, -1.005, -0.01, 0, 0.25, 1.25, 2.5, 15, 250].map(n => [n, p, rule])));
  }
  const values = candidates(tables.flat());
  return [...new Set([...values, ' True ', ' true', 'true ', 'tRue', 'FALSE', 'nO', 'No', ' YES ',
    'enable', 'disable', 'ok', 'nope', 'active', 'inactive'])];
}

const text = v => typeof v === 'string' && v.length <= 128 && !/[\uD800-\uDFFF]/u.test(v);
const parts = v => Array.isArray(v) && v.length <= 128 && v.every(text);

const poolResult = v => Array.isArray(v) && v.length === 3 && typeof v[0] === 'boolean' &&
  v.slice(1).every(Number.isSafeInteger);

function literal(entry, span) {
  if (span.length > 2048) return null;
  let row;
  try { row = JSON.parse(span); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 3) return null;
  const [args, a, b] = row;
  if (!Array.isArray(args) || JSON.stringify(a) === JSON.stringify(b)) return null;
  if (entry === 'symbolObject') {
    const [proto, iterator, tag, place] = args;
    return args.length === 4 && prototypes.includes(proto) && placements(proto).includes(place) &&
      (iterator === null || typeof iterator === 'boolean') && (tag === null || text(tag)) &&
      [a, b].every(v => typeof v === 'boolean') ? row : null;
  }
  if (entry === 'ApproxEqual') {
    return args.length === 4 && args.every(Number.isFinite) && [a, b].every(v => typeof v === 'boolean') ? row : null;
  }
  if (entry === 'roundTo') {
    return args.length === 3 && numeric(args[0]) && Math.abs(args[0]) <= Number.MAX_SAFE_INTEGER &&
      Number.isInteger(args[1]) && Math.abs(args[1]) <= 6 && rules.includes(args[2]) && numeric(a) && numeric(b) ? row : null;
  }
  if (entry === 'ForAttempt') {
    if (args.length !== 4 || !args.every(Number.isFinite) ||
        ![args[0], args[1], a, b].every(Number.isSafeInteger)) return null;
    return [args, String(a), String(b)];
  }
  if (entry === 'splitByCase') {
    if (![1, 2].includes(args.length) || !text(args[0]) || (args.length === 2 && !parts(args[1])) ||
        !parts(a) || !parts(b)) return null;
    return row;
  }
  if (entry === 'capacityPool') {
    return args.length === 3 && args.every(Number.isSafeInteger) && args.slice(1).every(n => n >= 0) &&
      poolResult(a) && poolResult(b) ? row : null;
  }
  if (entry === 'isPlainObject') {
    return args.length === 3 && ['plain', 'null', 'class'].includes(args[0]) && typeof args[1] === 'boolean' &&
      (args[2] === null || text(args[2])) && [a, b].every(v => typeof v === 'boolean') ? row : null;
  }
  return args.length === 1 && text(args[0]) && [a, b].every(v => v === 'invalid' || typeof v === 'boolean')
    ? [args[0], a, b] : null;
}

export function examples(entry, f) {
  if (f.riskCode !== 'T5') return [];
  return [...f.symptom.matchAll(/`[ \t]*(\[[^\n`]*\])[ \t]*`/g)].map(m => literal(entry, m[1]));
}

export function domain(project, reports, tables, expanded = false) {
  const extra = reports.flatMap(r => r.findings.flatMap(f =>
    examples(project.entry, f).filter(Boolean).map(c => c[0])));
  return [...new Set([...sweep(project.entry, tables, expanded), ...extra].map(v => JSON.stringify(v)))].map(v => JSON.parse(v));
}

const key = JSON.stringify;

// Reviewed source decisions, indexed by the candidate lines in the prompt.
// A correct output can come from another decision (for example, substituting
// a maximum versus skipping the upper clamp). Require both forms of evidence.
const sites = {
  StrToBool: { 'normalize case': [34], 'reject as true': [36], 'reject as false': [38] },
  parseBoolean: {
    'normalize case': [139], 'preserve spaces': [139],
    'reject as true': [10, 142, 154], 'reject as false': [11, 143, 156],
  },
  ForAttempt: {
    'minimum default': [61], 'maximum default': [65], 'factor default': [73],
    'attempt exponent': [78], 'overflow cap': [83], 'lower clamp': [88],
    'upper clamp': [91], 'nanosecond truncation': [86], 'inverted bounds': [68],
  },
  splitByCase: {
    'custom rising edge': [56], 'custom falling edge': [63], 'literal separators': [45],
    'repeated falling edge': [63], 'falling edge state': [63],
    'default separators': [13, 31], 'custom separators': [31], 'digit transitions': [16],
    'empty leading part': [46], 'empty trailing part': [78],
  },
};

// Bind every replay to its input order. A surviving change without a
// distinguishing probe is unresolved, never a hit or a confirmed gap.
export function evidence(project, reports, tables, matrix, expanded = false) {
  const { inputs, baseline, rows } = matrix;
  assert.deepEqual(inputs, domain(project, reports, tables, expanded));
  assert.equal(inputs.length, baseline.length);
  const positions = new Map(inputs.map((value, i) => [key(value), i]));
  const generated = sweep(project.entry, tables, expanded).map(arg => positions.get(key(arg)));
  assert.ok(rows.length && new Set(rows.map(r => key([r.group, r.change]))).size === rows.length);
  const open = [], unresolved = [], swept = [];
  const valid = v => project.entry === 'ForAttempt' ? typeof v === 'string' && /^-?\d+$/.test(v) :
    project.entry === 'capacityPool' ? poolResult(v) :
    project.entry === 'roundTo' ? numeric(v) :
    ['symbolObject', 'ApproxEqual', 'isPlainObject'].includes(project.entry) ? typeof v === 'boolean' :
    project.entry === 'splitByCase' ? Array.isArray(v) && v.every(x => typeof x === 'string') :
      typeof v === 'boolean' || v === 'invalid';
  assert.ok(baseline.every(valid));
  rows.forEach((row, id) => {
    assert.ok(row.group && row.change && Number.isSafeInteger(row.failures) && row.failures >= 0);
    for (const [k, v] of Object.entries(row.delta)) {
      assert.ok(/^(0|[1-9]\d*)$/.test(k) && +k < baseline.length && valid(v) && key(v) !== key(baseline[k]));
    }
    if (row.failures) return;
    if (!Object.keys(row.delta).length) { unresolved.push(id); return; }
    open.push(id);
    if (generated.some(k => Object.hasOwn(row.delta, k))) swept.push(id);
  });

  const rounds = reports.map(report => {
    const hits = new Set();
    const findings = report.findings.map((f, i) => {
      const candidate = /^\[O([1-9]\d*)\]/.exec(f.symptom);
      const line = candidate && project.rows[Number(candidate[1]) - 1]?.line;
      const claims = examples(project.entry, f).map(c => {
        if (!c) return { status: 'unsupported' };
        const [args, original, changed] = c;
        const k = positions.get(key(args));
        if (key(baseline[k]) !== key(original)) return { status: 'wrong baseline' };
        const ids = open.filter(id => key(rows[id].delta[k]) === key(changed));
        if (!ids.length) {
          const blocked = rows.flatMap((r, id) =>
            r.failures && key(r.delta[k]) === key(changed) ? [id] : []);
          if (blocked.length) return { index: k, ids, blocked, status: 'outside' };
        }
        for (const id of ids) hits.add(id);
        const groups = [...new Set(ids.map(id => rows[id].group)
          .filter(g => sites[project.entry]?.[g]?.includes(line)))];
        if (ids.length && !groups.length) return { index: k, ids, status: 'unbound decision' };
        return { index: k, ids, status: !ids.length ? 'outside' : groups.length === 1 ? 'matched' : 'ambiguous',
          group: groups.length === 1 ? groups[0] : null };
      });
      const groups = new Set(claims.map(c => c.group));
      const group = groups.size === 1 && claims.every(c => c.status === 'matched') ? claims[0].group : null;
      return { finding: i + 1, line, group, claims, severity: f.severity, riskCode: f.riskCode };
    });
    return { findings, hits: [...hits].sort((a, b) => a - b) };
  });
  const review = swept.map(id => {
    const row = rows[id];
    const k = generated.find(index => Object.hasOwn(row.delta, index));
    return { id, group: row.group, change: row.change, args: inputs[k],
      original: baseline[k], changed: row.delta[k] };
  });
  return { rounds, open, unresolved, swept, review, inventory: [...new Set(swept.map(i => rows[i].group))] };
}

// A grade disagreement is never settled by picking the lower deduction.
// Carry every unbound or conflicting record through the comparison.
export function reconcile(findings, inventory = []) {
  const pending = [], buckets = new Map();
  for (const f of findings) {
    if (!f.group || f.riskCode !== 'T5') { pending.push(f); continue; }
    if (!buckets.has(f.group)) buckets.set(f.group, []);
    buckets.get(f.group).push(f);
  }
  const groups = [], conflicts = [];
  for (const [group, members] of buckets) {
    if (new Set(members.map(f => f.severity)).size > 1) {
      conflicts.push(group);
      pending.push(...members);
    } else {
      groups.push({ group, severity: members[0].severity, refs: members.map(f => f.finding) });
    }
  }
  const missing = [...new Set(inventory)].filter(group => !buckets.has(group));
  return { groups, conflicts, pending, missing };
}
