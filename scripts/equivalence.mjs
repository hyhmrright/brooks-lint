import { classify, contrast } from './duty-contrast.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

// Only full statements from these pinned functions. Never remove parentheses
// around addition under division, or reverse comparisons on possible NaN.
function canonical(entry, line) {
  if (entry === 'roundTo') {
    if (line === "return round('round', number, precision, precision < 0 ? undefined : options);") {
      return "return round('round', number, precision, precision >= 0 ? options : undefined);";
    }
    if (line === 'return (Math.sign(scaledPrecise) * (Math.ceil(Math.abs(scaledPrecise)) - 1)) / power;') {
      return 'return Math.sign(scaledPrecise) * (Math.ceil(Math.abs(scaledPrecise)) - 1) / power;';
    }
    if (line === "if (Object.is(result, -0) && roundingRule === 'toNearestOrAwayFromZero') {") {
      return "if (roundingRule === 'toNearestOrAwayFromZero' && Object.is(result, -0)) {";
    }
  }
  // Either arm selects Path when RawPath equals Path. Restrict to
  // CleanPath's branch with the two reviewed assignments.
  if (entry === 'CleanPath' && line === 'if r.URL.RawPath == r.URL.Path {') return 'if false {';
  if (entry === 'simple_html_strip' && line.startsWith('html_stripper = re.compile(')) {
    return line.replace(/, (?:flags=)?0\)$/, ')');
  }
  return line;
}

export function resolve(entry, matrix, site, witness) {
  const direct = classify(matrix, site, witness);
  if (direct.status !== 'unbound' || !site) return direct;
  const [args, original, changed, before, after] = witness;
  const parts = site.promise.split(before);
  if (parts.length !== 2) return direct;
  const key = canonical(entry, (parts[0] + after + parts[1]).trim());
  const rows = matrix.rows.filter(r => r.line === site.line && canonical(entry, r.replacement) === key);
  if (rows.length !== 1) return direct;
  const result = classify(matrix, site, [args, original, changed, site.promise, rows[0].replacement]);
  return result.change ? { ...result, equivalent: true } : direct;
}

// Convert residual balanced deductions to warning units. A low numerator can
// hide substantial disagreement, so track the unscaled residual as well.
export function normalized(base, rounds) {
  const warning = scoreFindings([{ severity: 'warning' }]).deduction;
  const { values, spread: residualSpread } = contrast(base, rounds);
  const scores = values.map(v => v.raw === null ? null : 100 * base.covered / (base.total + v.deduction / warning));
  const spread = scores.includes(null) ? null : Math.max(...scores) - Math.min(...scores);
  const unresolved = values.map(v => v.pending.length);
  const signatures = rounds.map(r => JSON.stringify([...new Set(r.findings.flatMap(f =>
    f.claims.filter(c => c.status === 'verified').map(c => c.group)))].sort()));
  const sameDuties = new Set(signatures).size === 1;
  const complete = sameDuties && signatures[0] === JSON.stringify([...base.gaps].sort());
  // Preserve multiplicity and severity while ignoring presentation order.
  // A group can contain distinct changes with identical score effects.
  const evidence = rounds.map(r => JSON.stringify(r.findings.flatMap(f => {
    const edits = f.claims.filter(c => c.status === 'verified')
      .map(c => JSON.stringify([c.group, c.change])).sort();
    return edits.length ? [JSON.stringify([f.severity, edits])] : [];
  }).sort()));
  const identified = rounds.every(r => r.findings.every(f => f.claims.every(c =>
    c.status !== 'verified' || (typeof c.change === 'string' && c.change.length > 0))));
  const sameEvidence = identified && new Set(evidence).size === 1;
  const rejected = values.map(v => v.rejected.length);
  return { scores, spread, residualSpread, unresolved, sameDuties, complete, sameEvidence, rejected,
    withinTarget: rounds.length >= 3 && complete && sameEvidence && !rejected.some(Boolean) &&
      spread !== null && spread <= 5 && residualSpread <= 5 && base.covered > 0 &&
      !base.unresolved.length && unresolved.every(n => n === 0) };
}
