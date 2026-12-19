// Compare one matched pair. The provider reports usage for the entire turn.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { turnCost } from './turn-cost.mjs';

function breakdown(events) {
  const { total, uncached } = turnCost(events);
  const { input_tokens: input, cached_input_tokens: cached, output_tokens: output } = events.at(-1).usage;
  return { cached, uncachedInput: input - cached, output, uncached, total,
    cachedFraction: input ? cached / input : null };
}

export function compareUsage(before, after) {
  const baseline = breakdown(before);
  const candidate = breakdown(after);
  const delta = {};
  for (const key of ['cached', 'uncachedInput', 'output', 'uncached', 'total']) {
    delta[key] = candidate[key] - baseline[key];
  }
  return { baseline, candidate, delta, bothLower: delta.uncached < 0 && delta.total < 0 };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw new Error('Expected baseline and candidate JSONL paths');
  const load = file => readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse);
  console.log(JSON.stringify(compareUsage(load(process.argv[2]), load(process.argv[3]))));
}
