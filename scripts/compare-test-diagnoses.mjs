import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

// One group per parsed finding. A finding can bundle multiple behaviors.
function inventory({ answer, labels }, preset) {
  const report = parseReport(answer, { mode: 'test' });
  if (!report.valid) throw new Error(report.errors.join('\n'));
  if (report.score !== scoreFindings(report.findings, preset).score) {
    throw new Error('Score does not match the findings and preset');
  }
  if (!Array.isArray(labels) || labels.length !== report.findings.length) {
    throw new Error('Expected one label group per finding');
  }
  const map = new Map();
  for (const [index, group] of labels.entries()) {
    if (!Array.isArray(group) || !group.length) throw new Error('Empty or invalid label group');
    for (const behavior of group) {
      if (typeof behavior !== 'string' || !behavior.trim()) throw new Error('Missing behavior label');
      if (map.has(behavior)) throw new Error(`Duplicate behavior: ${behavior}`);
      map.set(behavior, { group: JSON.stringify([...group].sort()), severity: report.findings[index].severity });
    }
  }
  return { map, score: report.score };
}

export function compareDiagnoses(first, second, preset = 'balanced') {
  const { map: a, score: left } = inventory(first, preset);
  const { map: b, score: right } = inventory(second, preset);
  const shared = [...a.keys()].filter(key => b.has(key));
  return {
    onlyFirst: [...a.keys()].filter(key => !b.has(key)),
    onlySecond: [...b.keys()].filter(key => !a.has(key)),
    shared,
    union: new Set([...a.keys(), ...b.keys()]).size,
    regrouped: shared.filter(key => a.get(key).group !== b.get(key).group),
    regraded: shared.filter(key => a.get(key).severity !== b.get(key).severity),
    spread: Math.abs(left - right),
  };
}

// Compare all pairs within each snapshot. A tied score alone says
// nothing about whether two runs identified the same behaviors.
export function summarizeStability({ rounds, runs, preset = 'balanced' }) {
  if (!Number.isSafeInteger(rounds) || rounds < 2 || !Array.isArray(runs) || !runs.length) {
    throw new Error('Expected repeated reviews');
  }
  const snapshots = new Map(), traces = new Set();
  for (const run of runs) {
    if (!Number.isSafeInteger(run.index) || run.index < 0 || !Number.isInteger(run.round)
        || run.round < 1 || run.round > rounds || !/^[a-f0-9]{64}$/.test(run.trace_sha256)
        || !/^[a-f0-9]{64}$/.test(run.prompt_sha256) || traces.has(run.trace_sha256)) {
      throw new Error('Invalid review or repeated trace');
    }
    traces.add(run.trace_sha256);
    if (!snapshots.has(run.index)) snapshots.set(run.index, []);
    snapshots.get(run.index).push(run);
  }
  const results = [];
  let pairs = 0, totalGap = 0, ties = 0, differentTies = 0, sameBehaviors = 0, sameDiagnoses = 0;
  for (const [index, group] of snapshots) {
    group.sort((a, b) => a.round - b.round);
    if (group.length !== rounds || group.some((r, i) => r.round !== i + 1 || r.prompt_sha256 !== group[0].prompt_sha256)) {
      throw new Error('Incomplete snapshot or prompt drift');
    }
    const scores = group.map(r => inventory(r, preset).score);
    let range = 0;
    for (let i = 0; i < rounds; i++) {
      for (let j = i + 1; j < rounds; j++) {
        const { spread, onlyFirst, onlySecond, regrouped, regraded } = compareDiagnoses(group[i], group[j], preset);
        const identical = !onlyFirst.length && !onlySecond.length;
        if (identical) sameBehaviors++;
        if (identical && !regrouped.length && !regraded.length) sameDiagnoses++;
        if (!spread) {
          ties++;
          if (!identical) differentTies++;
        }
        pairs++;
        totalGap += spread;
        range = Math.max(range, spread);
      }
    }
    results.push({ index, scores, range });
  }
  return { snapshots: results.sort((a, b) => a.index - b.index), pairs,
    meanGap: totalGap / pairs, ties, differentTies, sameBehaviors, sameDiagnoses };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repeat = process.argv[2] === '--stability';
  const data = JSON.parse(readFileSync(process.argv[repeat ? 3 : 2], 'utf8'));
  const result = repeat ? summarizeStability(data) : compareDiagnoses(data.first, data.second, data.preset);
  console.log(JSON.stringify(result, null, 2));
}
