// Audit only. One record per scored finding backed by tested edits.
// A mixed finding retains independent evidence. Never pro-rate its weight.
export function vetoDeductions(findings) {
  let points = 0, refuted = 0, mixed = 0;
  for (const { deduction, vetoes } of findings) {
    if (!Number.isSafeInteger(deduction) || deduction <= 0 ||
        !Array.isArray(vetoes) || !vetoes.length ||
        Array.from(vetoes).some(value => typeof value !== 'boolean')) {
      throw new TypeError('Expected a positive deduction and explicit verdicts for every edit');
    }
    if (vetoes.every(Boolean)) {
      points += deduction;
      if (!Number.isSafeInteger(points)) throw new RangeError('Unsafe deduction total');
      refuted++;
    } else if (vetoes.some(Boolean)) {
      mixed++;
    }
  }
  return { points, refuted, mixed };
}
