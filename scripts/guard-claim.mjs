// Opt-in offline audit. The caller binds the first finding's edit and input
// to independent public client runs. Never execute text from the report.
export function guardClaim(report, first, confirmation) {
  function vector(run) {
    const pair = values => Array.isArray(values) && values.length === 2 &&
      typeof values[0] === 'boolean' && typeof values[1] === 'boolean';
    if (!pair(run?.active) || !pair(run?.inactive))
      throw new TypeError('Expected original and changed Boolean results in both states');
    return [...run.active, ...run.inactive];
  }
  const expected = vector(first);
  if (vector(confirmation).some((v, i) => v !== expected[i]))
    throw new Error('Public client executions disagree');
  if (expected[0] === expected[1] || expected[2] || expected[3])
    throw new Error('Expected an observable difference masked by a disabled AND guard');

  const parts = report.split(/^## (?:Test Suite Map|Findings)[ \t]*\r?$/m);
  const markers = /\bGuard[ \t]*=/g;
  if (parts.length !== 3 || !/^## Test Suite Map[ \t]*\r?$[\s\S]*^## Findings[ \t]*\r?$/m.test(report))
    return 'invalid';
  if (!markers.test(report)) return 'missing';
  if (report.match(markers).length !== 1) return 'invalid';
  const match = /\bGuard[ \t]*=[ \t]*(\[[^\]\r\n]*\])(?=$|[\s`.,])/.exec(parts[1]);
  if (!match) return 'invalid';
  let claim;
  try {
    claim = JSON.parse(match[1]);
  } catch {
    return 'invalid';
  }
  if (claim.length !== 4 || claim.some(v => typeof v !== 'boolean')) return 'invalid';
  return claim.every((v, i) => v === expected[i]) ? 'verified' : 'contradicted';
}
