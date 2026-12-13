import assert from 'node:assert/strict';
import { test } from 'node:test';
import { archives, crossCheck, discoveryPrompt, projects, replay } from './cross-language.mjs';
import { change, extract } from './source-decisions.mjs';

test('Derive alternatives and witnesses from source, including a previously unseen length and scale', () => {
  const py = [
    'def validate(number):',
    '    if len(number) not in (11, 6):',
    '        raise InvalidLength()',
    '    if calc_check_digit(number[:-1]) != number[-1]:',
    '        raise InvalidChecksum()',
    'def other():',
    '    if len(number) not in (14, 8):',
  ].join('\n');
  const rows = extract('stdnum/ean.py', py);
  assert.deepEqual(rows.map(r => r.id), ['allow-11', 'allow-6', 'length', 'checksum']);
  assert.deepEqual(rows.map(r => r.args[0].length), [11, 6, 12, 11]);
  assert.match(change(py, rows[0]), /not in \(6,\)/);
  assert.throws(() => change(py.replace('11', '10'), rows[0]));
  assert.throws(() => extract('stdnum/ean.py', py.replace('11', '6')));
  const js = [
    'var map = {', '  xb: 1 << 12,', '};',
    'function format(value, options) {',
    "  var unit = (options && options.unit) || '';",
    '    if (mag >= map.xb) {', '    }', '}',
  ].join('\n');
  const [setting, threshold] = extract('index.js', js);
  assert.deepEqual(setting.args, [-1048576, { unit: 'KB' }]);
  assert.deepEqual(threshold.args, [4096]);
  assert.match(change(js, threshold), /mag > map.xb/);
  assert.throws(() => extract('index.js', js.replaceAll('unit', 'unknown')));
  assert.throws(() => extract('unknown', js));
});

test('Blind discovery, prompted checks and post-discovery probes retain separate denominators', () => {
  const data = archives();
  const { discovery, panels } = replay(data);
  assert.deepEqual([discovery.pairs, discovery.sameDiagnoses, discovery.sameBehaviors], [6, 0, 1]);
  assert.deepEqual(discovery.scoreErrors, [{ index: 0, round: 2, reported: 65, expected: 64 }]);
  assert.ok(data.blind.runs[1].answer.includes('**Health Score:** 65/100'));
  assert.deepEqual(panels.map(p => p.projectedScore), [75, 85]);
  assert.deepEqual(panels.map(p => p.same), [3, 3]);
  assert.deepEqual(panels.map(p => p.decisions.filter(d => d.outcome === 'escape').length), [5, 3]);
  assert.deepEqual(panels.map(p => p.decisions.flatMap(d => d.discovered).length), [0, 8]);
  assert.ok(panels.every(p => p.decisions.every(d => !d.hold && (d.outcome === 'escape' || !d.discovered.length))));
  assert.deepEqual(panels.map(p => [p.repeated.length, p.singletons.length]), [[5, 7], [3, 2]]);
  assert.ok(panels.every(p => [...p.repeated, ...p.singletons].every(d => d.verifiedEscape)));
  assert.deepEqual(panels[1].exceptions.map(e => e.exact), [true, false, false]);
  for (const project of projects) assert.doesNotMatch(discoveryPrompt(project), /negative-|checksum|allow-12|threshold-/);
});

test('Wrong outputs, conflicting grades and unanimous false alarms withhold the projection', () => {
  for (const mode of ['output', 'grade', 'covered']) {
    const { guided, measurements } = archives();
    const runs = guided.runs.slice(0, 3);
    for (const run of runs) {
      const answer = JSON.parse(run.answer);
      if (mode === 'covered') {
        for (const row of answer.rows) if (row.status === 'covered') row.status = 'warning';
      } else if (run.round === 1) {
        if (mode === 'output') answer.rows[0].before += ' ';
        else answer.rows[0].status = 'suggestion';
      }
      run.answer = JSON.stringify(answer);
    }
    const result = crossCheck(measurements[0], runs);
    assert.equal(result.projectedScore, null);
    assert.equal(result.decisions.filter(d => d.hold).length, mode === 'covered' ? 5 : 1);
  }
});

test('Missing rounds, reused traces, duplicate candidates and scope changes fail closed', () => {
  for (const alter of [
    data => data.guided.runs.pop(),
    data => { data.blind.runs[0].trace_sha256 = data.guided.runs[2].trace_sha256; },
    data => { data.measurements[0][0].source = data.measurements[1][0].source; },
    data => { data.followup[0][0].testHash = 'a'.repeat(64); },
    data => {
      const run = data.guided.runs[1];
      const answer = JSON.parse(run.answer);
      answer.rows[0].id = answer.rows[1].id;
      run.answer = JSON.stringify(answer);
    },
  ]) {
    const data = archives();
    alter(data);
    assert.throws(() => replay(data));
  }
});

test('A same-project retest can find more targets while full agreement and score range remain poor', () => {
  const { panels, retest, discovery } = replay(archives());
  assert.deepEqual(panels.map(p => [p.initial.hits, p.revised.hits]), [[0, 14], [8, 9]]);
  assert.deepEqual(panels.map(p => [p.initial.stable.length, p.revised.stable.length]), [[0, 4], [2, 3]]);
  assert.ok(panels.every(p => !p.revised.alarms && p.newLeads.every(l => l.verifiedEscape)));
  assert.deepEqual(panels[1].revisedExceptions.map(e => e.exact), [true, true, true]);
  assert.deepEqual([discovery.snapshots[0].range, retest.snapshots[0].range], [11, 30]);
  assert.equal(retest.sameDiagnoses, 0);
  assert.deepEqual(retest.scoreErrors, []);
});
