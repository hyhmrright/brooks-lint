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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { first, second, preset } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  console.log(JSON.stringify(compareDiagnoses(first, second, preset), null, 2));
}
