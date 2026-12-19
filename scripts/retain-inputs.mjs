// Offline planning only. Keep each surviving edit and its group. Substitute
// a witness only when the old input stays represented by another example.
// The caller must replay the replacement against the pinned edit and controls.
export function retainInputs(removed, tuples, replay) {
  const key = JSON.stringify;
  function validate(t) {
    if (!Array.isArray(t) || t.length !== 6 || !Array.isArray(t[3]) ||
        !t[3].length || !t[3].every(Number.isFinite) ||
        typeof t[4] !== 'boolean' || typeof t[5] !== 'boolean' || t[4] === t[5])
      throw new TypeError('Expected a numeric input and opposite Boolean outputs');
  }
  tuples.forEach(validate);
  const result = tuples.slice();
  const pending = [];
  const seen = new Set();
  for (const { status, tuple } of removed) {
    if (status !== 'refuted') throw new Error('Unconfirmed removal');
    validate(tuple);
    const args = tuple[3];
    if (seen.has(key(args))) continue;
    seen.add(key(args));
    if (result.some(t => key(t[3]) === key(args))) continue;
    let placed = false;
    for (const [i, t] of result.entries()) {
      if (!result.some((u, j) => i !== j && key(u[3]) === key(t[3]))) continue;
      const candidate = replay(structuredClone(t), args.slice());
      if (!candidate) continue;
      validate(candidate);
      if (key(candidate.slice(0, 4)) !== key([...t.slice(0, 3), args])) throw new Error('Invalid replacement');
      result[i] = candidate;
      placed = true;
      break;
    }
    if (!placed) pending.push(args);
  }
  return { tuples: result, pending };
}
