import assert from 'node:assert/strict';
import test from 'node:test';
import { vetoDeductions } from './veto-deductions.mjs';

test('count one deduction per fully refuted finding, independent of edit count', () => {
  const rows = [
    { deduction: 5, vetoes: [true, true, true] },
    { deduction: 1, vetoes: [true] },
    { deduction: 5, vetoes: [false, true] },
    { deduction: 15, vetoes: [false] },
  ];
  assert.deepEqual(vetoDeductions(rows), { points: 6, refuted: 2, mixed: 1 });
  assert.deepEqual(vetoDeductions([]), { points: 0, refuted: 0, mixed: 0 });
});

test('never infer a veto from missing or ambiguous evidence', () => {
  for (const vetoes of [null, [], Array(2), [true, null], [1], ['false']]) {
    assert.throws(() => vetoDeductions([{ deduction: 5, vetoes }]), TypeError);
  }
  for (const deduction of [-1, 0, 0.5, Infinity, '5', NaN]) {
    assert.throws(() => vetoDeductions([{ deduction, vetoes: [true] }]), TypeError);
  }
  const row = { deduction: Number.MAX_SAFE_INTEGER, vetoes: [true] };
  assert.throws(() => vetoDeductions([row, row]), RangeError);
});
