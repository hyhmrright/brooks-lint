// Descriptive telemetry only. Never execute commands from a trace or use
// command text as proof that a check passed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function turnCost(events) {
  assert.equal(events.at(-1)?.type, 'turn.completed');
  assert.equal(events.filter(e => e.type === 'turn.completed').length, 1);
  assert.equal(events.filter(e => e.type === 'turn.started').length, 1);
  assert.ok(!events.some(e => e.type === 'turn.failed'));
  const { input_tokens: input, cached_input_tokens: cached, output_tokens: output } = events.at(-1).usage;
  const total = input + output;
  assert.ok([input, cached, output, total].every(n => Number.isSafeInteger(n) && n >= 0));
  assert.ok(cached <= input);

  let commands = 0, repeatedOutputs = 0;
  const seen = new Set();
  for (const e of events) {
    if (e.type !== 'item.completed' || e.item.type !== 'command_execution') continue;
    commands++;
    // Count each later command at most once, even for overlapping windows.
    const lines = e.item.aggregated_output.split(/\r?\n/).filter(line => line.trim());
    const windows = [];
    for (let i = 4; i <= lines.length; i++) {
      windows.push(lines.slice(i - 4, i).join('\n'));
    }
    if (windows.some(w => seen.has(w))) repeatedOutputs++;
    for (const w of windows) seen.add(w);
  }
  return { total, uncached: total - cached, commands, repeatedOutputs };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const events = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
  console.log(JSON.stringify(turnCost(events)));
}
