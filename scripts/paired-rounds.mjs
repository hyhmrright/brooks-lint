import { usageSchedule } from './usage-schedule.mjs';
import { scoreStability } from './score-stability.mjs';

// Supply both full turns together with their verified scores. Use null
// for an unverified score and omit a pair if either turn is unavailable.
export function pairedRounds(projects, rounds, observations) {
  const pairs = Array.from(observations);
  const schedule = usageSchedule(projects, rounds, pairs);
  const scores = new Map(projects.map(p => [p, new Map()]));
  for (const { project, round, baselineScore, candidateScore } of pairs) {
    scores.get(project).set(round, { round, baseline: baselineScore, candidate: candidateScore });
  }
  const stability = Object.fromEntries(projects.map(project =>
    [project, scoreStability(rounds, scores.get(project).values())]));
  const rows = schedule.rows.map(row => {
    const score = scores.get(row.project).get(row.round);
    const gap = !score || score.baseline === null || score.candidate === null
      ? null : Math.abs(score.baseline - score.candidate);
    return { ...row, gap, passes: gap !== null && gap <= 5 && row.comparison.bothLower };
  });
  return { rows, stability, passes: schedule.allLower && Object.values(stability).every(s => s.passes) };
}
