import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveryTrace } from './delivery-trace.mjs';

const start = { type: 'turn.started' };
const end = { type: 'turn.completed' };
const failed = { type: 'turn.failed' };
const done = item => ({ type: 'item.completed', item });
const check = exit_code => done({ type: 'command_execution', command: 'node check.mjs --joint', exit_code });
const message = (text, phase = 'final_answer') => done({ type: 'agent_message', phase, text });

test('a successful command cannot deliver a failed turn', () => {
  assert.deepEqual(deliveryTrace([start, check(0), failed]),
    { failed: true, attempts: 1, successfulCommands: 1, finals: 0, delivered: false });
  assert.equal(deliveryTrace([start, message('draft'), failed]).delivered, false);
});

test('count retries independently of delivery and ignore narration', () => {
  assert.deepEqual(deliveryTrace([start, message('reading', 'commentary'), check(1), check(0), message('report'), end]),
    { failed: false, attempts: 2, successfulCommands: 1, finals: 1, delivered: true });
  for (const items of [[], [message(' ')], [message('a'), message('b')]])
    assert.equal(deliveryTrace([start, ...items, end]).delivered, false);
});

test('reject truncated and combined traces', () => {
  for (const trace of [[], [start], [start, failed, end], [start, start, end], [start, end, check(0)], [check(0), start, end]])
    assert.throws(() => deliveryTrace(trace));
});
