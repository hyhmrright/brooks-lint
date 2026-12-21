// Compare one-line edits after parsing and witness verification. This
// checks membership and multiplicity only. Never execute reported text.
import assert from 'node:assert/strict';

export function editInventory({first,source}, allowed, tuples) {
  assert.ok(Number.isSafeInteger(first) && first > 0);
  const single = s => typeof s === 'string' && !/[\r\n]/.test(s);
  assert.ok(single(source) && source.length);
  function apply(from,to) {
    assert.ok(single(from) && from.length && single(to) && from !== to);
    const pos = source.indexOf(from);
    assert.ok(pos >= 0 && source.lastIndexOf(from) === pos, 'expected one anchor');
    return source.replace(from, () => to);
  }
  assert.ok(Array.isArray(allowed) && allowed.length && Array.isArray(tuples));
  const expected = new Set(allowed.map(pair => {
    assert.ok(Array.isArray(pair) && pair.length === 2);
    return apply(...pair);
  }));
  assert.equal(expected.size,allowed.length,'duplicate expected edit');
  const seen = new Set(), extra = [], repeated = [];
  for (const tuple of tuples) {
    assert.ok(Array.isArray(tuple) && tuple.length === 6 && tuple[0] === first);
    const line = apply(tuple[1],tuple[2]);
    if (seen.has(line)) repeated.push(line);
    else if (!expected.has(line)) extra.push(line);
    seen.add(line);
  }
  const missing = [...expected].filter(line => !seen.has(line));
  return { extra, repeated, missing, passes: !(extra.length || repeated.length || missing.length) };
}
