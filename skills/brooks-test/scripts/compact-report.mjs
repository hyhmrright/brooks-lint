import { readFileSync } from 'node:fs';

const matrix = readFileSync(new URL('../../_shared/source-coverage.md', import.meta.url), 'utf8');
const titles = new Set(matrix.split('---')[1].split(/\r?\n/)
  .filter(s => s.startsWith('  - ')).map(s => s.slice(4).trim()));

export function validCitation(source) {
  const [title, ...principle] = source.split(' — ');
  return titles.has(title) && /\p{L}/u.test(principle.join(' '));
}

export function validateOpener(expected) {
  if (typeof expected !== 'string' || !expected.trim() || /[\r\n]/.test(expected))
    throw new TypeError('Expected one nonblank line');
}

// The first nonblank map line can be fixed by the host before drafting.
export function mapOpener(text, expected) {
  validateOpener(expected);
  return validMap(text, expected);
}

export function validMap(text, expected) {
  const lines = text.split(/\r?\n/);
  const headings = lines.filter(line => /^\s*##(?:\s|$)/.test(line));
  if (headings.join('\n') !== '## Test Suite Map\n## Findings\n## Summary') return false;
  const start = lines.indexOf('## Test Suite Map') + 1;
  const first = lines.slice(start, lines.indexOf('## Findings')).find(line => line.trim());
  return expected === undefined ? !!first :
    first === expected && lines.filter(line => line === expected).length === 1;
}
