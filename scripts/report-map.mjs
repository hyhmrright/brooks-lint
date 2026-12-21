// Offline check for the literal opening line in compact English test reports.
// This is a format check only. Verify delivery and claims independently.
export function mapOpener(text, expected) {
  if (typeof expected !== 'string' || !expected.trim() || /[\r\n]/.test(expected))
    throw new TypeError('Expected one nonblank line');
  const lines = text.split(/\r?\n/);
  const headings = lines.filter(line => /^\s*##(?:\s|$)/.test(line));
  if (headings.join('\n') !== '## Test Suite Map\n## Findings\n## Summary') return false;
  const start = lines.indexOf('## Test Suite Map') + 1;
  const body = lines.slice(start, lines.indexOf('## Findings'));
  return body.find(line => line.trim()) === expected &&
    lines.filter(line => line === expected).length === 1;
}
