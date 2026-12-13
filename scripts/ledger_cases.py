"""Reviewed probe adapters for capacity accounting and object classification."""

GO = '''
package retry
import ("encoding/json"; "os"; "testing")
func TestProbe(t *testing.T) {
    data, err := os.ReadFile("inputs.json")
    var inputs [][3]int64
    if err != nil || json.Unmarshal(data, &inputs) != nil { t.Fatal("missing inputs") }
    outputs := [][]any{}
    for _, x := range inputs {
        pool := newCapacityPool(x[0])
        accepted := pool.acquire(x[1])
        available := pool.available
        pool.release(x[2])
        outputs = append(outputs, []any{accepted, available, pool.available})
    }
    b, err := json.Marshal(outputs)
    if err != nil || os.WriteFile("outputs.json", b, 0600) != nil { t.Fatal("output failure") }
}
'''
TS = '''
import { readFileSync, writeFileSync } from 'node:fs';
it('parts probe', () => {
  const inputs = JSON.parse(readFileSync('inputs.json', 'utf8'));
  const outputs = inputs.map(([proto, iterator, tag]) => {
    const value = proto === 'plain' ? {} : proto === 'null' ? Object.create(null) : new (class {})();
    if (iterator) value[Symbol.iterator] = true;
    if (tag !== null) value[Symbol.toStringTag] = tag;
    return isPlainObject(value);
  });
  writeFileSync('outputs.json', JSON.stringify(outputs));
});
'''

CHANGES = {
    'capacityPool': [
        ('negative sentinel', 'p.maxCapacity < 0', 'p.maxCapacity == -1'),
        ('negative sentinel', 'p.maxCapacity < 0', 'p.maxCapacity <= 0'),
        ('exact admission', 'p.available < cost', 'p.available <= cost'),
        ('exact admission', 'p.available < cost', 'p.available < cost || cost == p.available && cost > 0'),
        ('zero cost', 'p.available < cost', 'p.available < cost || cost == 0'),
        ('failed debit', 'return false', 'p.available = 0; return false'),
        ('partial release', 'p.available += cost', 'p.available = p.maxCapacity'),
        ('partial release', 'p.available += cost', 'if cost != 0 { p.available += cost } else { p.available = p.maxCapacity }'),
        ('saturation', 'cost >= p.maxCapacity-p.available', 'p.available+cost >= p.maxCapacity'),
    ],
    'isPlainObject': [
        ('module exception', '=== "[object Module]"', '=== ""'),
        ('module exception', '=== "[object Module]"', '.toLowerCase() === "[object module]"'),
        ('module exception', '=== "[object Module]"', '=== "[object Module]" && prototype !== null'),
        ('tag rejection', 'Symbol.toStringTag in value', 'typeof value[Symbol.toStringTag] === "string"'),
        ('tag rejection', 'Symbol.toStringTag in value', 'Symbol.toStringTag in value && prototype !== null'),
        ('iterator rejection', 'Symbol.iterator in value', 'Symbol.iterator in value && prototype !== null'),
        ('iterator rejection', 'Symbol.iterator in value', 'Symbol.iterator in value && !(Symbol.toStringTag in value)'),
        ('class rejection', 'prototype !== null &&', 'prototype !== null && !(Symbol.toStringTag in value) &&'),
        ('class rejection', 'Object.getPrototypeOf(prototype) !== null', 'false'),
    ],
}

# Selected after reading the reports. Keep these outside the blind denominator.
RECHECK = {
    'ForAttempt': [
        ('minimum precision', 'minf := float64(min)', 'minf := float64(float32(min))'),
    ],
    'splitByCase': [
        ('default separators', '"-", "_", "/", "."', '"-", "_", "/", ".", " "'),
        ('custom repetition', '(splitters as unknown as string).includes(char)',
         '(splitters as unknown as string).includes(char) && (!separators || !seen.has(char)); seen.add(char)'),
    ],
    'capacityPool': [
        ('partial release', 'p.available += cost', 'p.available = p.maxCapacity - 1'),
        ('unlimited zero', 'if p.unlimited() {\n\t\treturn true', 'if p.unlimited() && cost > 0 {\n\t\treturn true'),
        ('saturation', 'cost >= p.maxCapacity-p.available',
         'cost >= p.maxCapacity-p.available && (p.available == p.maxCapacity || cost >= p.maxCapacity)'),
    ],
    'isPlainObject': [
        ('module exception', '=== "[object Module]"', '.startsWith("[object Module")'),
        ('tag rejection', 'Symbol.toStringTag in value', 'value[Symbol.toStringTag]'),
    ],
}
