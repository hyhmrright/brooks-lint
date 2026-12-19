import test from 'node:test';
import assert from 'node:assert/strict';
import { turnCost } from './turn-cost.mjs';

const start = { type: 'turn.started' };
const end = { type: 'turn.completed', usage: {
  input_tokens: 100, cached_input_tokens: 30, output_tokens: 15, reasoning_output_tokens: 5
} };
const command = (output, exit = 0) => ({ type: 'item.completed', item: {
  type: 'command_execution', aggregated_output: output, exit_code: exit
} });

test('account for the whole turn including retries and count repeated blocks across commands', () => {
  const block = 'a\nb\nc\nd\ne\n';
  const events = [start, command(block + block), command('a\nb\nc'), command('error', 2),
    command('prefix\n' + block.replaceAll('\n', '\r\n\r\n')), end];
  assert.deepEqual(turnCost(events), { total: 115, uncached: 85, commands: 4, repeatedOutputs: 1 });
});

test('reject ambiguous traces, missing cache counts and invalid token arithmetic', () => {
  for (const events of [[start], [end], [start, end, end], [start, start, end],
    [start, { type: 'turn.failed' }, end], [start, end, command('late')]]) {
    assert.throws(() => turnCost(events));
  }
  for (const cached of [undefined, -1, 101, 0.5, '0']) {
    assert.throws(() => turnCost([start, { ...end, usage: { ...end.usage, cached_input_tokens: cached } }]));
  }
});
