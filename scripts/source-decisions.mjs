// Bounded operators for reviewed grammars. No expressions from reports.
import { extractTransfer } from './stable-panel.mjs';
import assert from 'node:assert/strict';

const options = new Map([
  ['unit', [-1048576, 'KB']],
  ['decimalPlaces', [-1536, 0]],
  ['fixedDecimals', [-1024, true]],
  ['unitSeparator', [-1024, ' ']],
  ['thousandsSeparator', [-1000, ',']],
]);

export function extract(path, source) {
  const decisions = [];
  const lines = source.split('\n');
  function add(index, id, replacement, args) {
    const original = lines[index];
    assert.ok(original !== replacement && !decisions.some(d => d.id === id), 'Ambiguous decision');
    decisions.push({ id, line: index + 1, patch: [original, replacement], args });
  }
  if (path === 'lib/abbrev.rb' || path === 'lru/lru.go') {
    extractTransfer(path, lines, add);
  } else if (path === 'stdnum/ean.py') {
    const start = lines.findIndex(line => /^def validate\(/.test(line));
    assert.ok(start >= 0);
    for (let i = start + 1; i < lines.length && !/^def /.test(lines[i]); i++) {
      const line = lines[i];
      const match = /^    if len\(number\) not in \((\d+(?:, \d+)+)\):$/.exec(line);
      if (match) {
        const lengths = match[1].split(', ').map(Number);
        assert.ok(lengths.every(n => n >= 2 && n <= 64) && new Set(lengths).size === lengths.length);
        for (const n of lengths) {
          const rest = lengths.filter(x => x !== n);
          const tuple = rest.join(', ') + (rest.length === 1 ? ',' : '');
          add(i, 'allow-' + n, line.replace(match[1], tuple), ['0'.repeat(n)]);
        }
        const missing = Math.max(...lengths) + 1;
        add(i, 'length', '    if False:', ['0'.repeat(missing)]);
      }
      if (line === '    if calc_check_digit(number[:-1]) != number[-1]:') {
        const valid = decisions.find(d => d.id.startsWith('allow-'));
        assert.ok(valid, 'Missing length domain');
        add(i, 'checksum', '    if False:', [valid.args[0].slice(1) + '1']);
      }
    }
  } else {
    assert.equal(path, 'index.js');
    const start = lines.indexOf('function format(value, options) {');
    const end = lines.indexOf('}', start + 1);
    assert.ok(start >= 0 && end > start);
    for (let i = start + 1; i < end; i++) {
      const line = lines[i];
      const option = /^  var (\w+) = .*?options && options\.(\w+)\b/.exec(line);
      if (option) {
        const [, key, field] = option;
        assert.ok(key === field && options.has(key), 'Unsupported option');
        const [value, setting] = options.get(key);
        add(i, 'negative-' + key, line.replace('options &&', 'value >= 0 && options &&'), [value, { [key]: setting }]);
      }
      const boundary = /if \(mag >= map\.(\w+)\) \{$/.exec(line);
      if (boundary) {
        const unit = boundary[1];
        const entry = lines.find(s => s.trimStart().startsWith(unit + ':'));
        const scale = /: +(?:1 << (\d+)|Math\.pow\(1024, (\d+)\)),?$/.exec(entry);
        assert.ok(scale, 'Unsupported unit scale');
        if (scale[1]) assert.ok(Number(scale[1]) < 31, 'Unsupported signed shift');
        const value = scale[1] ? 2 ** Number(scale[1]) : 1024 ** Number(scale[2]);
        assert.ok(Number.isSafeInteger(value));
        add(i, 'threshold-' + unit, line.replace('>=', '>'), [value]);
      }
    }
  }
  assert.ok(decisions.length, 'No supported decisions');
  return decisions;
}

export function change(source, { line, patch: [from, to] }) {
  const lines = source.split('\n');
  assert.equal(lines[line - 1], from);
  lines[line - 1] = to;
  return lines.join('\n');
}

// Reviewed follow-up operators. These never enter the blind or guided prompts.
export function followup(path, source) {
  const lines = source.split('\n');
  function edit(id, anchor, from, to, args) {
    const hits = lines.filter(line => line.includes(anchor));
    assert.equal(hits.length, 1, anchor);
    const [line] = hits;
    assert.equal(line.split(from).length, 2);
    return { id, line: lines.indexOf(line) + 1, patch: [line, line.replace(from, () => to)], args };
  }
  if (path === 'stdnum/ean.py') return [
    edit('hyphens-only', 'number = compact(number)', 'compact(number)', "number.replace('-', '')", ['7351 3537']),
    edit('conditional-compact', 'number = compact(number)', 'compact(number)',
      "compact(number) if '-' in number else number", ['7351 3537']),
    edit('allow-9', 'if len(number) not in', '12, 8', '12, 9, 8', ['000000000']),
    edit('spaces', 'return clean(number', "' -'", "'-'", ['7351 3537']),
    edit('strip', 'return clean(number', '.strip()', '', ['\t73513537\t']),
    ...['X', 'x', 'A'].map(last => edit('digits', 'if not isdigits(number)', 'not isdigits(number)', 'False', ['7351353' + last])),
  ];
  assert.equal(path, 'index.js');
  const custom = 'options && options.unit && map[options.unit.toLowerCase()]';
  return [
    ...extract(path, source).filter(d => d.id.startsWith('threshold-')).map(d => {
      const unit = d.id.slice('threshold-'.length);
      const bound = 'mag >= map.' + unit;
      return edit('early-' + unit, bound, bound, bound + ' - 1', [d.args[0] - 1]);
    }),
    edit('fixed-zero', 'var decimalPlaces =', ': 2;', ': (options && options.fixedDecimals ? 0 : 2);',
      [1024, { fixedDecimals: true }]),
    edit('explicit-sign', 'var val = value', '= value', '= (' + custom + ' ? Math.abs(value) : value)',
      [-1024, { unit: 'kb' }]),
    edit('explicit-precision', 'var str = val.toFixed', '(decimalPlaces)', '(' + custom + ' ? 2 : decimalPlaces)',
      [1280, { unit: 'kb', decimalPlaces: 1 }]),
    edit('fixed-grouping', 'if (thousandsSeparator)', 'thousandsSeparator', 'thousandsSeparator && !fixedDecimals',
      [1000, { thousandsSeparator: ',', fixedDecimals: true }]),
    edit('larger-unit', 'if (!unit ||', ') {', ' || mag < map[unit.toLowerCase()]) {', [1024, { unit: 'mb' }]),
    edit('explicit-grouping', 'if (thousandsSeparator)', 'thousandsSeparator', 'thousandsSeparator && !(options && options.unit)',
      [1024, { unit: 'b', thousandsSeparator: ',' }]),
    edit('explicit-separator', 'return str + unitSeparator', 'unitSeparator', "(options && options.unit ? '' : unitSeparator)",
      [1024, { unit: 'b', unitSeparator: ' ' }]),
    edit('upper-output', 'return str + unitSeparator', '+ unit;', '+ unit.toUpperCase();', [1024, { unit: 'kb' }]),
    edit('uppercase', 'if (!unit ||', 'map[unit.toLowerCase()]', 'map[unit]', [1024, { unit: 'B' }]),
    edit('fixed-default', 'var fixedDecimals =', 'options.fixedDecimals)',
      'options.fixedDecimals && options.decimalPlaces !== undefined)', [1024, { fixedDecimals: true }]),
    edit('precision', 'var decimalPlaces =', ': 2;', ': 1;', [1264]),
    edit('grouping', 'var formatThousandsRegExp', '/g;', '/;', [1234567, { unit: 'b', thousandsSeparator: ',' }]),
    ...['tb', 'pb'].map(unit => edit('explicit-' + unit, 'if (!unit ||', ') {',
      " || unit.toLowerCase() === '" + unit + "') {", [1024, { unit }])),
  ];
}
