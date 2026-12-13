import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { archives, firstChecks, refreshChecks, replay } from './open-reviews.mjs';
import { extract } from './ast-panel.mjs';
import { reconcile, scopeHash } from '../skills/brooks-test/scripts/review-ledger.mjs';

test('Python AST works outside known packages, never imports code and separates repeats and scopes', () => {
  const content = [
    'raise RuntimeError("never execute me")', '# if invented: pass', 'class Cart:',
    '    async def price(self, rows):', '        if rows and len(rows) > 1:',
    '            assert all(x for x in rows if x)', '        return "é" + str(rows)',
    'def again(rows):', '    str(rows)', '    str(rows)',
  ].join('\n');
  const map = source => extract([{ path: 'new/shop.py', content: source }])[0];
  const a = map(content), b = map('\n# moved\n' + content);
  assert.notEqual(a.digest, b.digest);
  assert.deepEqual(a.sites.map(r => r.id), b.sites.map(r => r.id));
  assert.ok(a.sites.some(r => r.kind === 'Assert' && r.scope === 'Cart.price'));
  assert.ok(a.sites.some(r => r.kind === 'filter' && r.text === 'x'));
  assert.equal(a.sites.filter(r => r.kind === 'If').length, 1);
  const repeated = a.sites.filter(r => r.text === 'str(rows)');
  assert.equal(new Set(repeated.map(r => r.id)).size, 3);
  assert.deepEqual(map('v = "if True: return"').sites, []);
  assert.throws(() => map('def broken('));
});

const scope = { source: 'a'.repeat(64), tests: 'b'.repeat(64), preset: 'balanced' };
const digest = scopeHash(scope);
const finding = (obligation, evidence, riskCode = 'T5') =>
  ({ severity: 'warning', riskCode, claims: [{ obligation, evidence }] });
const round = (n, ...findings) => ({ scopeHash: digest, trace: n.repeat(64), findings });
function initial() {
  const item = finding('value', 'check result');
  const rounds = [round('1', item, item), round('2', item), round('3', finding('setup', 'hidden dependency', 'T1'))];
  const { queue } = reconcile({ scope, rounds });
  const checks = ['4','5','6'].map(n => ({ trace: n.repeat(64), scopeHash: digest,
    rows: queue.map(({ key, revision }) => ({ key, revision, status: 'warning', evidence: 'confirmed at test.py:5' })) }));
  return { scope, rounds, checks };
}

test('Union preserves singletons, counts each round once and rejects vote reuse or scope drift', () => {
  const input = initial();
  const result = reconcile(input);
  assert.deepEqual(result.raw, [90, 95, 95]);
  assert.deepEqual(result.ledger.map(r => r.support).sort(), [1, 2]);
  assert.equal(result.score, 90);
  input.rounds.reverse();
  assert.equal(reconcile(input).score, 90);
  assert.throws(() => reconcile({ ...input, checks: [...input.checks, input.checks[0]] }));
  assert.throws(() => reconcile({ ...input, scope: { ...scope, preset: 'strict' } }));
  assert.throws(() => reconcile({ ...input, scope: { ...scope, tests: 'c'.repeat(64) } }));
});

test('Only affected evidence is reopened and a partial refresh can settle it', () => {
  const input = initial();
  input.rounds.push(round('7', finding('value', 'new boundary')));
  const result = reconcile(input);
  assert.equal(result.score, null);
  assert.equal(result.stale.length, 3);
  assert.equal(result.queue.length, 1);
  const [{ key, revision }] = result.queue;
  for (const n of ['8', '9', 'a']) input.checks.push({ trace: n.repeat(64), scopeHash: digest,
    rows: [{ key, revision, status: 'dismissed', evidence: 'caught by tests.py:8' }] });
  assert.equal(reconcile(input).score, 95);
  input.checks.at(-1).rows[0].status = 'suggestion';
  assert.equal(reconcile(input).score, null);
});

test('Fresh discoveries and equal-total disagreements must not produce a clean score', () => {
  const input = initial();
  input.checks.forEach((c, i) => { c.rows[i % 2].status = 'suggestion'; });
  assert.equal(reconcile(input).score, null);
  input.rounds.push(round('7', finding('value', 'different cause', 'T3')));
  assert.equal(reconcile(input).queue.length, 3);
  assert.equal(reconcile({ scope, rounds: [round('1')] }).score, null);
});

test('Identical totals after the score floor do not establish agreement', () => {
  const rounds = ['1', '2', '3'].map(n => round(n, ...Array.from({ length: 22 }, (_, i) => finding('f' + i, 'witness'))));
  const { queue } = reconcile({ scope, rounds });
  const checks = ['4', '5', '6'].map((n, i) => ({ trace: n.repeat(64), scopeHash: digest,
    rows: queue.map(({ key, revision }, j) => ({ key, revision, status: i === j ? 'dismissed' : 'warning', evidence: 'line 5' })) }));
  const result = reconcile({ scope, rounds, checks });
  assert.deepEqual(result.raw, [0, 0, 0]);
  assert.equal(result.score, null);
  assert.equal(result.queue.length, 3);
});

test('Open discovery, adjudication and a targeted refresh remain distinct', () => {
  const arms = archives(), reviews = firstChecks(), refresh = refreshChecks();
  const { discovery, rechecks, refreshed } = replay(arms, reviews, refresh);
  assert.deepEqual(discovery.map(d => [d.meanGap, d.sameDiagnoses]), [[112 / 6, 0], [7, 0]]);
  assert.deepEqual(rechecks.map(r => [r.issues, r.singletons, r.range, r.score]), [[7, 3, 8, null], [29, 11, 0, 0]]);
  assert.deepEqual(rechecks[1].deductions, [136, 136, 136]);
  assert.deepEqual(refreshed, { revisited: 2, stale: 6, score: null, pending: ['repr'], observedRange: [65, 69] });
  refresh.runs[0].trace_sha256 = arms[0].runs[0].trace_sha256;
  assert.throws(() => replay(arms, reviews, refresh), /Repeated trace/);
});

test('Go parser separates receivers without resolving the target package', t => {
  const env = { ...process.env, GOWORK: 'off', GOENV: 'off', GOPROXY: 'off', GOTOOLCHAIN: 'local' };
  if (spawnSync('go', ['version'], { env }).error?.code === 'ENOENT') return t.skip('Go unavailable');
  const dir = mkdtempSync(join(tmpdir(), 'go-map-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'prices.go');
  const parse = prefix => {
    writeFileSync(path, prefix + [
      'package arbitrary',
      'func (b *Basket) price(v int) int { if v > 0 && v < 9 { return sum(v) }; return 0 }',
      'func (b *Bundle) price(v int) int { return sum(v) }',
    ].join('\n'));
    return JSON.parse(execFileSync('go', ['run', 'skills/brooks-test/scripts/source-map.go', '--', path],
      { env, encoding: 'utf8', timeout: 120000 }))[0].sites;
  };
  const sites = parse('');
  assert.deepEqual(sites.filter(s => s.kind === 'Call').map(s => s.scope), ['*Basket.price', '*Bundle.price']);
  assert.equal(sites.filter(s => s.kind === '&&').length, 2);
  assert.deepEqual(parse('// panic()\n').map(s => s.id), sites.map(s => s.id));
});
