import test from 'node:test';
import assert from 'node:assert/strict';
import { bind, candidates, grid } from './discovery-grid.mjs';
import { design, history, panel } from './discovery-panel.mjs';
import { request, scopes } from './discovery-design.mjs';
import { assertionsFor, protection } from './duty-contrast.mjs';
import { adjudicate } from './grammar-panel.mjs';

test('explicit helper scope cannot silently turn into call-site-only scoring', () => {
  assert.match(request(scopes[0]), /in the helpers explicitly included/);
  assert.doesNotMatch(request(scopes[0]), /confined to helpers.*unscored/);
  assert.match(request(scopes[1]), /confined to helpers.*unscored/);
});

test('extract independent edits from previously unseen names without executing candidates', () => {
  const rows = [{ line: 42, promise: 'band = rate >= high ? 9 : rate >= low ? 4 : 0;' },
    { line: 43, promise: 'if (limit > edge) ++cursor;' }];
  const proposals = candidates(rows);
  const lower = proposals.find(r => r.after === '> low');
  assert.equal(lower.replacement, 'band = rate >= high ? 9 : rate > low ? 4 : 0;');
  assert.ok(proposals.some(r => r.replacement === 'if (limit > edge) cursor;'));
  assert.deepEqual(bind(rows, [{ ...lower, line: 41 }]), []);
  assert.deepEqual(bind(rows, [lower, lower]), []);
  assert.deepEqual(bind(rows, [lower]), [lower]);
  assert.deepEqual(candidates([{ line: 1, promise: 'x >= y && z >= y' }]), []);
});

test('domain grids honor numeric guards and declaration constraints', () => {
  const ticks = grid('tickStep', 'const tau = Math.sqrt(17);');
  assert.ok(ticks.some(([x, y]) => x === 0 && y === Math.sqrt(17)));
  assert.ok(ticks.every(([x, y, n]) => x !== y && n > 0));
  const clamp = grid('mathClamp');
  assert.equal(clamp.length, 350);
  assert.ok(clamp.every(([, opts]) => ('min' in opts || 'max' in opts) !== ('minimum' in opts || 'maximum' in opts)));
  assert.throws(() => grid('unknown'), /Unknown argument/);
});

test('all reviewed edits retain their identities and test status across search and replay', () => {
  const past = history();
  const stats = design.map(({ count, replay: m }, i) => {
    const identity = ({ delta, ...row }) => row;
    assert.deepEqual(m.rows.map(identity), past[i].rows.map(identity));
    const generated = bind(scopes[i].rows, m.rows);
    const survivors = m.rows.filter(r => !r.failures);
    assert.ok(survivors.every(r => Object.keys(r.delta).length));
    const cover = assertionsFor(m, m.inputs.length);
    assert.deepEqual(cover.missing, []);
    const positions = cover.assertions.map(a => a.position);
    const rate = ps => protection(m.rows, m.inputs.length, ps).rate;
    assert.equal(rate(positions), 100);
    assert.ok(rate([]) < 100);
    assert.equal(rate([positions[0]]), rate([positions[0], positions[0]]));
    for (const row of m.rows.filter(r => r.failures)) {
      const site = scopes[i].rows.find(s => s.line === row.line);
      for (const [k, value] of Object.entries(row.delta)) {
        const claim = [m.inputs[k], m.baseline[k], value, site.promise, row.replacement];
        assert.equal(adjudicate(scopes[i].entry, m, site, claim).status, 'blocked');
      }
    }
    return [count, survivors.length, generated.filter(r => !r.failures).length, positions.length];
  });
  assert.deepEqual(stats, [[3000, 25, 20, 7], [350, 16, 14, 7], [84, 12, 3, 3]]);
});

test('fresh discovery remains distinct from map hits, generated edits and archived evidence', async () => {
  const { results } = await panel();
  const [ticks, clamp, chi] = results;
  assert.deepEqual(ticks.score.raw, [45, 70, null]);
  assert.equal(ticks.score.spread, null);
  assert.equal(ticks.rounds[2].mapOnly.length, 13);
  assert.equal(ticks.rounds[2].report.length, 0);
  assert.deepEqual(results.map(r => [r.score.verified.length, r.missed.length, r.history.prior.length,
    r.history.notRediscovered.length, r.history.retained.length, r.history.assisted.length]),
  [[10, 11, 9, 9, 19, 25], [9, 7, 14, 7, 16, 16], [4, 8, 10, 7, 11, 11]]);
  for (const r of results) {
    assert.equal(r.accepted, false);
    assert.equal(r.history.assisted.length + r.history.stillMissing.length, r.score.survivors);
    assert.ok(r.history.prior.every(c => r.history.retained.includes(c)));
    assert.ok(r.progression.every((n, i) => i === 0 || n > r.progression[i - 1]));
  }
  assert.deepEqual([clamp.score.spread, chi.score.spread], [0, 0]);
  assert.equal(clamp.score.sameDuties, false);
  assert.deepEqual(chi.score.unresolved, [1, 1, 1]);
});

test('post-hoc continuation checks distinguish no observation from a string result', async () => {
  const { matrices } = await panel();
  const { load } = await import('./equivalence-panel.mjs');
  const m = load('discovery96-continuation', '88dee3194fc927e06acdc4c63f03cc972269187f990819664b38b988e78386d6');
  assert.deepEqual(m.inputs.slice(0, -1), matrices[2].inputs);
  assert.deepEqual(m.baseline.slice(0, -1), matrices[2].baseline);
  const [initial, next] = m.rows;
  assert.equal(initial.failures, 0);
  assert.equal(initial.delta[m.inputs.findIndex(([path]) => path === '/a')], '/b');
  assert.equal(next.failures, 0);
  assert.equal(m.baseline.at(-1), '/users/1');
  assert.deepEqual(Object.values(next.delta), Array(m.inputs.length).fill(null));
  const site = scopes[2].rows.find(r => r.line === next.line);
  const check = output => adjudicate('CleanPath', m, site,
    [m.inputs.at(-1), '/users/1', output, site.promise, 'return']);
  assert.equal(check(null).status, 'verified');
  assert.equal(check('').status, 'outside');
});

test('characterization adds threshold findings without supplying a missing score', async () => {
  const { results: [r] } = await panel({ characterize: true });
  assert.deepEqual(r.score.raw, [35, 35, null]);
  assert.equal(r.score.spread, null);
  assert.equal(r.score.verified.length, 14);
  assert.equal(r.score.verified.filter(c => c.startsWith('9:')).length, 3);
  assert.equal(r.accepted, false);
});
