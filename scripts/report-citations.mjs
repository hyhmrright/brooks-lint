import { validCitation } from '../skills/brooks-test/scripts/compact-report.mjs';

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
    if (sources.length !== 1 || !validCitation(sources[0])) invalid.push(i + 1);
  }
  return { findings: blocks.length, invalid };
}
