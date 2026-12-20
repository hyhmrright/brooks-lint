import { readFileSync } from 'node:fs';

const matrix = readFileSync(new URL('../skills/_shared/source-coverage.md', import.meta.url), 'utf8');
const titles = new Set(matrix.split('---')[1].split(/\r?\n/).filter(s => s.startsWith('  - ')).map(s => s.slice(4).trim()));

// Offline diagnostic for compact English test reports with one Source line
// per finding. This checks form only. Review principle relevance separately.
export function reportCitations(text) {
  const blocks = [];
  let state = 'start';
  for (const line of text.split(/\r?\n/)) {
    if (line === '## Findings' || line === '## Summary') {
      if (line === '## Findings' && state === 'start') state = 'body';
      else if (line === '## Summary' && state === 'body') state = 'end';
      else throw new Error('ambiguous compact report');
    } else if (state === 'body') {
      if (/^\s*\*\*/.test(line)) {
        if (!/^\*\*T[1-6]\b/.test(line)) throw new Error('unexpected compact title');
        blocks.push([]);
      }
      if (line.startsWith('Source:')) {
        if (!blocks.length) throw new Error('orphan compact source');
        blocks.at(-1).push(line.slice(7).trim());
      }
    }
  }
  if (!blocks.length || state !== 'end') throw new Error('incomplete compact report');
  const invalid = [];
  for (const [i, sources] of blocks.entries()) {
    const [title, ...principle] = (sources[0] ?? '').split(' — ');
    if (sources.length !== 1 || !titles.has(title) || !/\p{L}/u.test(principle.join(' '))) invalid.push(i + 1);
  }
  return { findings: blocks.length, invalid };
}
