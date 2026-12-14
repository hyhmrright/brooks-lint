import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { snapshot } from './test-upstream-blind.mjs';
import { duties } from './ast-duties.mjs';
import { projects, maps } from './recheck-design.mjs';
import { edits } from './verdict-design.mjs';
import { challenge } from './verdict-challenge.mjs';

export function valid(i, args) {
  return Array.isArray(args) && args.length >= (i ? 1 : 2) && args.length <= 3 &&
    args.every(x => Number.isFinite(x) && Math.abs(x) <= 1000);
}

export function reference(i, [x, lower, upper]) {
  if (!i && upper === undefined) return x > lower ? lower : x;
  if (i && lower > upper) return 'ValueError';
  if (x < lower || lower > upper) return lower;
  return x > upper ? upper : x;
}

export function execute(parent, i, args) {
  assert.ok(args.every(a => valid(i, a)));
  const [source, test] = snapshot(parent, projects[i]);
  assert.deepEqual(duties(source, 'clamp'), maps[i]);
  const legacy = i ? [] : [...edits[1], ...challenge(1, maps[0]).rows].map(r => r.slice(0, 3));
  const helper = fileURLToPath(new URL('./recheck_clamp.py', import.meta.url));
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3', ['-I', '-B', helper], {
    input: JSON.stringify({ source: source.content, test: test.content, args, legacy }), timeout: 30000,
  }));
}
