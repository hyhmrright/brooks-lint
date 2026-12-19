// Offline only. The caller validates the primary tuple and binds each
// independent run to the same surviving edit before calling this helper.
export function bodyDetector(report, primary, first, confirmation) {
  const valid = a => Array.isArray(a) && a.length === 4 &&
    Number.isFinite(a[0]) && Number.isFinite(a[1]) &&
    typeof a[2] === 'boolean' && typeof a[3] === 'boolean' && a[2] !== a[3];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!valid(first) || !valid(confirmation) || !same(first, confirmation))
    throw new Error('Expected matching independent observations of a change');
  if (!Array.isArray(primary) || primary.length !== 6 || !Array.isArray(primary[3]) ||
      !valid([...primary[3], ...primary.slice(4)]) || same(primary[3], first.slice(0, 2)))
    throw new Error('Expected a distinct primary detector');

  const sections = report.split(/^## (?:Findings|Summary)[ \t]*\r?$/m);
  if (sections.length !== 3 || !/^## Findings[ \t]*\r?$[\s\S]*^## Summary[ \t]*\r?$/m.test(report))
    return 'invalid';
  const count = report.match(/\bAlso[ \t]*=/g)?.length ?? 0;
  if (!count) return 'missing';
  const match = /^Symptom:[^\r\n`]*`(\[[^`\r\n]+\])`[ \t]+Also=[ \t]*(\[[^\]\r\n]*\])[ \t]*\r?$/m.exec(sections[1]);
  if (count !== 1 || !match) return 'invalid';
  try {
    const claim = JSON.parse(match[2]);
    if (!same(JSON.parse(match[1]), primary) || !valid(claim)) return 'invalid';
    return same(first, claim) ? 'verified' : 'contradicted';
  } catch {
    return 'invalid';
  }
}
