// Offline only. Callers attest full-suite status after inspecting original assertions.
// A pass allows consideration for drafting. It does not establish public API impact.
export function screenHistory(site, edits, evidence) {
  const fields = ['repo', 'revision', 'file', 'source'];
  if (!fields.every(k => typeof site[k] === 'string' && site[k].trim()) ||
      !Number.isSafeInteger(site.line) || site.line < 1 || /[\r\n]/.test(site.source))
    throw new TypeError('Invalid source site');
  return edits.map(tuple => {
    const [line, from, to] = tuple;
    const { source } = site;
    if (line !== site.line || typeof from !== 'string' || !from.trim() ||
        typeof to !== 'string' || /[\r\n]/.test(to) || from === to ||
        !source.includes(from) || source.indexOf(from) !== source.lastIndexOf(from))
      throw new TypeError('Expected a unique single-line edit at the pinned site');
    const edited = source.replace(from, () => to);
    const runs = evidence.filter(r => r.line === line && r.edited === edited &&
      fields.every(k => site[k] === r[k]));
    let status = 'unresolved';
    if (runs.length && runs.every(r => r.baselinePassed === true)) {
      if (runs.every(r => r.suite === 'passed')) status = 'eligible';
      if (runs.every(r => r.suite === 'assertion-failed' &&
          typeof r.assertion === 'string' && r.assertion.trim())) status = 'refuted';
    }
    return { tuple, edited, status };
  });
}
