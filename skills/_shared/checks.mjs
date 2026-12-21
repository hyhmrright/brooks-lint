// Pure checks on caller-supplied evidence. No project traversal or command execution.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

// Find a shortest directed cycle containing the disputed edge.
export function cycleThrough(edges, from, to) {
  const graph = new Map();
  for (const edge of edges) {
    if (!Array.isArray(edge) || edge.length !== 2 ||
        !edge.every(name => typeof name === 'string' && name.trim())) throw new TypeError('expected module pair');
    const [a, b] = edge;
    if (!graph.has(a)) graph.set(a, new Set());
    graph.get(a).add(b);
  }
  if (!graph.get(from)?.has(to)) throw new Error('edge absent');
  const parent = new Map([[to, null]]);
  const queue = [to];
  for (const node of queue) {
    if (node === from) {
      const path = [];
      for (let n = node; n !== null; n = parent.get(n)) path.push(n);
      return [from, ...path.reverse()];
    }
    for (const next of graph.get(node) ?? []) {
      if (parent.has(next)) continue;
      parent.set(next, node);
      queue.push(next);
    }
  }
  return null;
}

function bounds(value) {
  if (value == null) return null;
  const pair = Array.isArray(value) ? value : [value, value];
  if (pair.length !== 2 || ![1, 2, 3].includes(pair[0]) ||
      ![1, 2, 3].includes(pair[1]) || pair[0] > pair[1]) throw new RangeError('invalid factor');
  return pair;
}

export function debtEstimate({ pain, spread, setup, saved, upkeep }) {
  const p = bounds(pain), s = bounds(spread);
  const priority = p && s ? [p[0] * s[0], p[1] * s[1]] : null;
  // Exact integer units (e.g. minutes) avoid rounding near a whole recurrence.
  const costs = [setup, saved, upkeep];
  if (costs.some(n => n != null && (!Number.isSafeInteger(n) || n < 0))) throw new RangeError('invalid cost');
  const breakEven = costs.every(Number.isSafeInteger) && saved > upkeep
    ? Number((BigInt(setup) + BigInt(saved - upkeep) - 1n) / BigInt(saved - upkeep)) : null;
  return { priority, breakEven };
}

// Consistency only. Never treat an arbitrary JSON report as proof.
export function checkRun(result, exit, sourceBytes, contract) {
  if (result?.status === 'unverified' && exit === 2 && result.reason?.trim()) return 'incomplete';
  if (!((result?.status === 'verified' && exit === 0) ||
        (result?.status === 'counterexample' && exit === 1))) throw new Error('status or exit mismatch');
  if (!Buffer.isBuffer(sourceBytes) || result.source_sha256 !== createHash('sha256').update(sourceBytes).digest('hex'))
    throw new Error('source mismatch');
  if (!contract || typeof contract !== 'object' || Array.isArray(contract) ||
      !isDeepStrictEqual(result.contract, contract)) throw new Error('contract mismatch');
  if (typeof result.lean_certificate !== 'string' || !result.lean_certificate.trim())
    throw new Error('missing certificate');
  return 'consistent';
}
