import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requireComplete } from './test-completeness.mjs';

test('full lane rejects skipped checks even when the runner exits successfully', () => {
  requireComplete('node', '# tests 4\n# skipped 0\n');
  requireComplete('python', 'Ran 2 tests in 1.3s\n\nOK\n');
  assert.throws(() => requireComplete('node', '# tests 4\n# skipped 1\n'));
  assert.throws(() => requireComplete('node', ''));
  assert.throws(() => requireComplete('python', 'Ran 2 tests in 1s\nOK (skipped=1)\n'));
  assert.throws(() => requireComplete('python', 'Ran 0 tests in 0s\nOK\n'));
});
