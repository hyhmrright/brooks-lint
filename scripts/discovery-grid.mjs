// Source-only candidate generation. Bind by site and resulting line to a
// separately reviewed executable inventory. No report text reaches source.
export function candidates(rows) {
  const found = new Map();
  for (const { line, promise } of rows) {
    function emit(before, after) {
      if (promise.split(before).length !== 2) return;
      const replacement = promise.replace(before, () => after);
      found.set(line + ':' + replacement, { line, before, after, replacement });
    }
    for (const [, op, operand] of promise.matchAll(/(>=?|<=?) (\w+(?:\.\d+)?)/g)) {
      emit(op + ' ' + operand, op[0] + (op.length === 1 ? '=' : '') + ' ' + operand);
    }
    for (const [, id] of promise.matchAll(/(?:\+\+|--)(\w+)/g)) {
      emit('++' + id, id);
      emit('--' + id, id);
    }
    const condition = /^if \(([^()]+)\)/.exec(promise)?.[1] ?? /^if (.+) \{$/.exec(promise)?.[1];
    if (condition) {
      for (const term of condition.split(' && ')) {
        emit(term, 'true');
        emit(term, 'false');
      }
      const bound = /^(\w+) [<>] (\w+)$/.exec(condition);
      if (bound) {
        const [, input, limit] = bound;
        emit(condition, limit + ' && ' + condition);
        emit(condition, input + ' >= 0 && ' + condition);
        emit(condition, condition + ' && ' + limit + ' !== 0');
      }
    }
    const fallback = /^(\w+) \?\?= (\w+);$/.exec(promise);
    if (fallback) {
      emit('??=', '||=');
      emit(fallback[2], fallback[2] + ' || undefined');
    }
    const local = /^return (\w+);$/.exec(promise)?.[1];
    if (local) {
      emit(local, '0');
      emit(local, local + ' < 0 ? -' + local + ' : ' + local);
    }
    for (const [call, fn, list] of promise.matchAll(/(\w+)\((\w+, \w+, \w+)\)/g)) {
      const [a, b, count] = list.split(', ');
      for (const op of ['ceil', 'floor']) emit(call, fn + '(' + a + ', ' + b + ', Math.' + op + '(' + count + '))');
      emit(call, fn + '(0, ' + b + ' - ' + a + ', ' + count + ')');
    }
    for (const [call, arg] of promise.matchAll(/Math\.max\(0, (\w+)\)/g)) {
      emit(call, arg);
      emit(call, 'Math.max(0, Math.floor(' + arg + '))');
    }
    const assignment = /^(\w+) = (\w+(?:\.\w+)+)$/.exec(promise);
    if (assignment) {
      for (const peer of rows) {
        const other = /^(\w+) = (\w+(?:\.\w+)+)$/.exec(peer.promise);
        if (other && other[1] === assignment[1] && other[2] !== assignment[2]) emit(assignment[2], other[2]);
      }
    }
  }
  return [...found.values()];
}

const product = (...axes) => axes.reduce((rows, axis) =>
  rows.flatMap(row => axis.map(value => [...row, value])), [[]]);

// Domain adapters know the argument shapes, never the report or mutant outputs.
export function grid(entry, source) {
  const small = [-2, -1, 0, 1, 2];
  if (entry === 'tickStep') {
    const roots = [...source.matchAll(/Math\.sqrt\((\d+)\)/g)].map(m => Math.sqrt(Number(m[1])));
    const points = [...new Set([...small, ...roots, ...[1, 10].flatMap(scale =>
      Array.from({ length: 11 }, (_, i) => i / scale))])];
    return product(points, points, [0.5, 1, 1.5, 2, 3]).filter(([x, y]) => x !== y);
  }
  if (entry === 'mathClamp') {
    const shapes = [['min', 'max'], ['minimum', 'maximum']].flatMap(([a, b]) => [
      ...small.map(x => ({ [a]: x })), ...small.map(y => ({ [b]: y })),
      ...product(small, small).map(([x, y]) => ({ [a]: x, [b]: y })),
    ]);
    return product(small, shapes);
  }
  if (entry === 'CleanPath') {
    const paths = ['/', '/a', '/a//b', '/a b', '/a/b/', '/a/../b'];
    return product(['', ...paths], paths.flatMap(path => [
      ['', path], [path.replace('a', '%61').replace(' ', '%20'), path],
    ])).map(([route, [raw, path]]) => [route, raw, path]);
  }
  throw new Error('Unknown argument domain');
}

// A candidate identifies an edit only through its site and complete result.
export function bind(rows, inventory, generate = candidates) {
  return generate(rows).flatMap(({ line, replacement }) => {
    const hits = inventory.filter(row => row.line === line && row.replacement === replacement);
    return hits.length === 1 ? hits : [];
  });
}
