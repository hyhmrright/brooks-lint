"""Fixed adaptations for the three retention scopes. Inputs are data only."""
import json
import re

import alias_runner
import ledger_cases

GO = '''
package r1
import ("encoding/json"; "os"; "testing")
func TestProbe(t *testing.T) {
    data, err := os.ReadFile("../inputs.json")
    var inputs [][4]float64
    if err != nil || json.Unmarshal(data, &inputs) != nil { t.Fatal("missing inputs") }
    outputs := []bool{}
    for _, x := range inputs {
        outputs = append(outputs, Interval{x[0],x[1]}.ApproxEqual(Interval{x[2],x[3]}))
    }
    b, err := json.Marshal(outputs)
    if err != nil || os.WriteFile("../outputs.json", b, 0600) != nil { t.Fatal("output failure") }
}
'''

TS = '''
import { runInNewContext } from 'node:vm';
import { readFileSync, writeFileSync } from 'node:fs';
it('parts probe', () => {
  const inputs = JSON.parse(readFileSync('inputs.json', 'utf8'));
  const outputs = inputs.map(([proto, iterator, tag, placement]) => {
    const value = {
      plain: () => ({}),
      null: () => Object.create(null),
      rooted: () => Object.create(Object.create(null)),
      foreign: () => runInNewContext('({})'),
      class: () => new (class {})(),
    }[proto]();
    if (placement === 'inherited' && !['class', 'rooted'].includes(proto)) throw Error('unsafe prototype');
    const target = placement === 'inherited' ? Object.getPrototypeOf(value) : value;
    if (iterator !== null) target[Symbol.iterator] = iterator;
    if (tag !== null) target[Symbol.toStringTag] = tag;
    return isPlainObject(value);
  });
  writeFileSync('outputs.json', JSON.stringify(outputs));
});
'''

JS = '''
import { roundTo } from './index.js';
import { readFileSync, writeFileSync } from 'node:fs';
const inputs = JSON.parse(readFileSync('inputs.json', 'utf8'));
const outputs = inputs.map(([n, precision, roundingRule]) => {
  const value = roundTo(n === '-0' ? -0 : n, precision, {roundingRule});
  if (!Number.isFinite(value)) throw Error('non-finite result');
  return Object.is(value, -0) ? '-0' : value;
});
writeFileSync('outputs.json', JSON.stringify(outputs));
'''


def run_node(root, count=11):
    proc = alias_runner.checked_run(['node', '--test', '--test-reporter=tap', 'test.js'], root, {})
    if not re.search(rf'^# tests {count}$', proc.stdout, re.M) or not re.search(r'^# skipped 0$', proc.stdout, re.M):
        raise ValueError(proc.stdout[-500:])
    failures = len(re.findall(r'^not ok ', proc.stdout, re.M))
    if bool(failures) != bool(proc.returncode):
        raise ValueError('Test status mismatch')
    probe = alias_runner.checked_run(['node', 'probe.mjs'], root, {})
    if probe.returncode:
        raise ValueError(probe.stderr[-500:])
    return dict(failures=failures, outputs=json.loads((root / 'outputs.json').read_text()))


CHANGES = {
    'symbolObject': ledger_cases.CHANGES['isPlainObject'] + ledger_cases.RECHECK['isPlainObject'] + [
        ('prototype depth', 'Object.getPrototypeOf(prototype) !== null', 'true'),
        ('prototype depth', 'Object.getPrototypeOf(prototype) !== null', 'Object.getPrototypeOf(value) !== null'),
        ('iterator inheritance', 'Symbol.iterator in value', 'Object.hasOwn(value, Symbol.iterator)'),
        ('iterator presence', 'Symbol.iterator in value', 'value[Symbol.iterator]'),
        ('tag inheritance', 'Symbol.toStringTag in value', 'Object.hasOwn(value, Symbol.toStringTag)'),
        ('module exception', '=== "[object Module]"', '=== "[object Module]" && Object.hasOwn(value, Symbol.toStringTag)'),
    ],
    'ApproxEqual': [
        ('empty receiver', 'other.Length() <= 2*epsilon', 'other.Length() < 2*epsilon'),
        ('empty receiver', 'other.Length() <= 2*epsilon', 'other.Length() <= epsilon'),
        ('empty argument', 'i.Length() <= 2*epsilon', 'i.Length() < 2*epsilon'),
        ('empty argument', 'i.Length() <= 2*epsilon', 'i.Length() <= epsilon'),
        ('empty argument', 'i.Length() <= 2*epsilon', 'true'),
        ('empty argument', 'i.Length() <= 2*epsilon', 'false'),
        ('lower endpoint', 'math.Abs(other.Lo-i.Lo) <= epsilon', 'math.Abs(other.Lo-i.Lo) < epsilon'),
        ('upper endpoint', 'math.Abs(other.Hi-i.Hi) <= epsilon', 'math.Abs(other.Hi-i.Hi) < epsilon'),
        ('endpoint conjunction', '<= epsilon &&', '<= epsilon ||'),
        ('noncanonical empty', 'if i.IsEmpty() {\n\t\treturn other.Length()', 'if i == EmptyInterval() {\n\t\treturn other.Length()'),
    ],
    'roundTo': [
        ('rule routing', "method === 'round' && roundingRule", "method === 'round' && power >= 1 && roundingRule"),
        ('rule routing', "method === 'round' && roundingRule", "method === 'round' && power === 1 && roundingRule"),
        ('up', 'Math.ceil(scaledPrecise) / power;', 'Math.ceil(number) / power;'),
        ('down', 'Math.floor(scaledPrecise) / power;', 'Math.floor(number) / power;'),
        ('toward zero', 'Math.trunc(scaledPrecise) / power;', 'Math.trunc(number) / power;'),
        ('away from zero', 'scaledPrecise >= 0 ?', 'true ?'),
        ('away from zero', 'scaledPrecise >= 0 ?', 'power !== 1 || scaledPrecise >= 0 ?'),
        ('even tie', 'floor % 2 === 0', 'floor % 2 === 1'),
        ('even tie', 'floor % 2 === 0', 'power === 1 && floor % 2 === 0'),
        ('even fallback', 'Math.round(scaledPrecise) / power', 'Math.round(scaledPrecise)'),
        ('signed zero', 'if (Object.is(result, -0))', "if (roundingRule !== 'towardZero' && Object.is(result, -0))"),
    ],
}

# Post-discovery sensitivity experiment. Enumerate scale omissions across
# every branch, including ones already covered by the tests.
def rounding_edits(source):
    pattern = r'^\s*return (.+) / power;$'
    returns = re.findall(pattern, source, re.M)
    if len(returns) != 8:
        raise ValueError('Rounding branch drift')
    for label, expr in zip(['up', 'down', 'toward zero', 'away from zero', 'even tie',
                            'even fallback', 'nearest away', 'wrapper'], returns, strict=True):
        if label == 'even fallback':  # Already present in the primary panel.
            continue
        yield label + ' rescaling', f'return {expr} / power;', f'return {expr};'
    yield 'up integer', 'return Math.ceil(scaledPrecise) / power;', 'return (Math.floor(scaledPrecise) + 1) / power;'
    yield 'down integer', 'return Math.floor(scaledPrecise) / power;', 'return (Math.ceil(scaledPrecise) - 1) / power;'
    yield ('toward zero integer', 'Math.trunc(scaledPrecise) / power',
           'Math.sign(scaledPrecise) * (Math.ceil(Math.abs(scaledPrecise)) - 1) / power')
    yield ('away integer', 'scaledPrecise >= 0 ? Math.ceil(scaledPrecise) : Math.floor(scaledPrecise)',
           'scaledPrecise >= 0 ? Math.floor(scaledPrecise) + 1 : Math.ceil(scaledPrecise) - 1')
    yield ('away integer', 'scaledPrecise >= 0 ? Math.ceil(scaledPrecise) : Math.floor(scaledPrecise)',
           'Math.sign(scaledPrecise) * (Math.floor(Math.abs(scaledPrecise)) + 1)')
    yield ('noise removal', 'const scaledPrecise = removeScalingNoise(number * power);',
           "const scaledPrecise = roundingRule === 'toNearestOrAwayFromZero' ? removeScalingNoise(number * power) : number * power;")
    yield ('even negative tie', 'Math.abs(scaledPrecise - Math.trunc(scaledPrecise)) === 0.5',
           'scaledPrecise - Math.trunc(scaledPrecise) <= -0.5 || scaledPrecise - Math.trunc(scaledPrecise) === 0.5')
    yield ('even negative fallback', 'return Math.round(scaledPrecise) / power;',
           'return (scaledPrecise < 0 ? Math.trunc(scaledPrecise) : Math.round(scaledPrecise)) / power;')
    yield ('negative precision', '10 ** precision',
           "10 ** (roundingRule === 'toNearestOrAwayFromZero' ? precision : Math.abs(precision))")
    yield ('signed zero', 'if (Object.is(result, -0))',
           "if (roundingRule === 'toNearestOrAwayFromZero' && Object.is(result, -0))")
    yield ('input sign', 'if (Object.is(number, -0))',
           "if (['up', 'toNearestOrAwayFromZero'].includes(roundingRule) && Object.is(number, -0))")
    yield ('option forwarding', "round('round', number, precision, options)",
           "round('round', number, precision, precision >= 0 ? options : undefined)")
