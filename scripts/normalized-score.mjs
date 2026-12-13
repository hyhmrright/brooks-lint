// Experimental comparison only. Never substitute this for a Health Score.
import assert from 'node:assert/strict';
import { verifyInventory } from '../skills/brooks-test/scripts/behavior-inventory.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

export function normalizedComparison(rounds, plan, preset = 'balanced') {
  const size = plan.rows.length;
  assert.ok(size > 0 && rounds.length >= 2);
  verifyInventory(plan);
  const unit = scoreFindings([{ severity: 'warning' }], preset).deduction;
  const scores = rounds.map(({ findings, inventoryDigest }) => {
    assert.equal(inventoryDigest, plan.digest, 'Mismatched source inventory');
    const { score, deduction } = scoreFindings(findings, preset);
    // One warning-equivalent per site is the midpoint, regardless of preset.
    const density = deduction / (unit * size);
    return { score, deduction, density, normalized: 100 / (1 + density) };
  });
  const gaps = scores.flatMap((s, i) => scores.slice(i + 1).map(other => ({
    score: Math.abs(s.score - other.score), normalized: Math.abs(s.normalized - other.normalized),
    deduction: Math.abs(s.deduction - other.deduction),
  })));
  const average = key => gaps.reduce((n, pair) => n + pair[key], 0) / gaps.length;
  return { size, scores, meanGap: { score: average('score'), normalized: average('normalized'), deduction: average('deduction') } };
}
