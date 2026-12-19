import { compareUsage } from './cache-usage.mjs';

// Callers bind traces to project and round before comparison. Missing
// deliveries remain in the denominator even when neither side completed.
export function usageSchedule(projects, rounds, observations) {
  if (!Array.isArray(projects) || !projects.length ||
      projects.some(p => typeof p !== 'string' || !p.trim()) ||
      new Set(projects).size !== projects.length ||
      !Number.isSafeInteger(rounds) || rounds < 1) throw new Error('Invalid schedule');

  const byProject = new Map(projects.map(p => [p, new Map()]));
  for (const { project, round, baseline, candidate } of observations) {
    const slots = byProject.get(project);
    if (!slots || !Number.isInteger(round) || round < 1 || round > rounds || slots.has(round))
      throw new Error('Unexpected or duplicate observation');
    slots.set(round, compareUsage(baseline, candidate));
  }
  const rows = [];
  for (const [project, slots] of byProject) {
    for (let round = 1; round <= rounds; round++) {
      rows.push({ project, round, comparison: slots.get(round) ?? null });
    }
  }
  const lower = rows.filter(r => r.comparison?.bothLower).length;
  return { rows, lower, missing: rows.filter(r => !r.comparison).length, allLower: lower === rows.length };
}
