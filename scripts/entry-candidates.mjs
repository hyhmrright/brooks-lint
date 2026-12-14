// Candidate strings are for matching only. Never pass these to a runner.
import { candidates } from './discovery-grid.mjs';

export function proposals(rows) {
  const found = candidates(rows);
  for (const { line, promise } of rows) {
    function emit(before, after) {
      const parts = promise.split(before);
      if (parts.length !== 2) return;
      const replacement = parts[0] + after + parts[1];
      if (!found.some(r => r.line === line && r.replacement === replacement)) {
        found.push({ line, before, after, replacement });
      }
    }

    // Perturb one numeric argument on one branch at a time.
    for (const [call, fn, a, b, n] of promise.matchAll(/(\w+)\((\w+), (\w+), (\w+)\)/g)) {
      emit(call, `${fn}(${a}, ${b}, ${n} > 0 && ${n} < 1 ? 1 : ${n})`);
      emit(call, `${fn}(${a} > 0 ? 0 : ${a}, ${b}, ${n})`);
    }
    for (const [expr, name, op, number] of promise.matchAll(/\b([a-zA-Z_]\w*) (<|\*) ([1-9]\d*)\b(?!\.)/g)) {
      const next = Number(number) + (op === '<' ? -1 : 1);
      if (Number.isSafeInteger(next)) emit(expr, name + ' ' + op + ' ' + next);
    }

    // Drop one offset or scale, preserving the surrounding expression.
    for (const [term, value] of promise.matchAll(/\((\w+) - \w+\)/g)) {
      emit(term, '(' + value + ')');
      emit(term, 'Math.max(1, ' + term.slice(1, -1) + ')');
    }
    const scale = /^return (.+) \/ \w+;$/.exec(promise);
    if (scale) emit(promise, 'return ' + scale[1] + ';');
    for (const [test] of promise.matchAll(/\b\w+ % 2 === 0\b/g)) emit(test, test.slice(0, -1) + '1');

    // Follow a guarded return to its compared input, and an empty-state
    // guard to alternate assignments of that same local.
    const local = /^return (\w+);$/.exec(promise)?.[1];
    const empty = /^if (\w+) == "" \{$/.exec(promise)?.[1];
    const call = /^\w+\.\w+ = (\w+\.\w+)\((\w+)\)$/.exec(promise);
    if (!local && !empty && !call) continue;
    for (const peer of rows) {
      const guard = /^if \((\w+) [<>] (\w+)\) \{$/.exec(peer.promise);
      if (local && peer.line === line - 1 && guard?.[2] === local) {
        emit(local, local + ' || ' + guard[1]);
      }
      const assign = /^(\w+) = (\w+(?:\.\w+)+)$/.exec(peer.promise);
      if (!assign) continue;
      const [, name, field] = assign;
      if (empty === name && peer.line > line) {
        emit(name + ' == ""', name + ' == "" || ' + name + ' != ' + field);
      }
      if (call && call[2] === name && peer.line < line) {
        emit(call[1] + '(' + name + ')', call[1] + '(' + field + ')');
      }
    }
  }
  return found;
}
