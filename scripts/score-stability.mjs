// One project's planned rounds. A missing delivery cannot reduce the spread.
export function scoreStability(rounds, observations) {
  if (!Number.isSafeInteger(rounds) || rounds < 2) throw new Error('Invalid round count');
  const seen = new Set();
  let min = 100, max = 0, maxGap = 0, over = 0, paired = 0, delivered = 0;
  for (const { round, baseline, candidate } of observations) {
    if (!Number.isInteger(round) || round < 1 || round > rounds || seen.has(round))
      throw new Error('Unexpected or duplicate round');
    seen.add(round);
    for (const score of [baseline, candidate]) {
      if (score !== null && (!Number.isInteger(score) || score < 0 || score > 100))
        throw new Error('Invalid score');
    }
    if (candidate === null) continue;
    delivered++;
    min = Math.min(min, candidate);
    max = Math.max(max, candidate);
    if (baseline === null) continue;
    paired++;
    const gap = Math.abs(candidate - baseline);
    if (gap > 5) over++;
    maxGap = Math.max(maxGap, gap);
  }
  return {
    missing: rounds - paired, over,
    maxGap: paired ? maxGap : null,
    spread: delivered >= 2 ? max - min : null,
    passes: paired === rounds && !over && max - min <= 5
  };
}
