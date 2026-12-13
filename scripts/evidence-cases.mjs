// Reviewed adapters define the input domain, public oracle and mutation operators.
// No text from a report is used to construct a program.
import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';

const hex = s => Buffer.from(s).toString('hex');
const split = values => values.map(hex);
const alphabet = ['a', 'A', 'δ', 'Δ', '1', '٢', '_', '-'];
const classes = ['lower', 'upper', 'lower', 'upper', 'digit', 'digit', 'other', 'other'];
const pairs = alphabet.flatMap((a, i) => alphabet.map((b, j) => {
  const together = classes[i] === classes[j] || (classes[i] === 'upper' && classes[j] === 'lower');
  return { input: hex(a + b), expected: split(together ? [a + b] : [a, b]) };
}));
const invalid = ['ff', '61ff', 'ff42', '61ff42'].map(input => ({ input, expected: [input] }));

function go(site) {
  const { text, kind } = site;
  if (kind === 'If' && text === '!utf8.ValidString(src)') {
    return [
      ['invalid', 'Preserve the original bytes of any malformed string', 'false && ' + text, invalid],
      ['invalid', 'Preserve the original bytes of any malformed string', text + ' && src[len(src)-1] >= 128', invalid],
    ];
  }
  if (kind === 'If' && text === 'len(s) > 0') {
    return [['nonempty', 'Emit no empty segment after moving an uppercase rune', 'len(s) >= 0', pairs]];
  }
  if (kind === 'If' && text === 'class == lastClass') {
    // A transition can fail in one direction while its reverse still works.
    // A two-character transition can be masked by the later acronym adjustment.
    const names = ['lower', 'upper', 'digit', 'other'];
    const rules = [['other-group', 'Group adjacent non-letter non-digit separators together',
      text + ' && (class != 4 || runes[len(runes)-1][0] == r)', pairs]];
    for (const [i, left] of names.entries()) {
      for (const [j, right] of names.entries()) {
        if (i === j) continue;
        const domain = pairs.filter((_, k) => classes[Math.floor(k / alphabet.length)] === left &&
          classes[k % alphabet.length] === right);
        if (left === 'upper' && right === 'lower') {
          for (const a of ['A', 'Δ']) for (const b of ['a', 'δ']) {
            domain.push({ input: hex(a + a + b), expected: split([a, a + b]) });
          }
        }
        rules.push([left + '-' + right, 'Preserve the documented split for ' + left + ' followed by ' + right,
          text + ' || (lastClass == ' + (i + 1) + ' && class == ' + (j + 1) + ')', domain]);
      }
    }
    return rules;
  }
  const m = /^unicode\.Is(Lower|Upper|Digit)\((.+)\)$/.exec(text);
  if (!m || !['case', '&&'].includes(kind)) return [];
  const key = m[1].toLowerCase();
  const id = (kind === 'case' ? '' : 'move-') + key;
  const contract = kind === 'case' ? 'Classify Unicode ' + key + ' runes before grouping'
    : 'Recognize the ' + key + ' side of an uppercase to lowercase transition';
  return [127, 255].map(limit => [id, contract, '(' + m[2] + ' <= ' + limit + ' && ' + text + ')', pairs]);
}

const byteCases = ['00', '01', '6162', 'fbff', 'ffffff'];
const b64 = h => Buffer.from(h, 'hex').toString('base64url');
const encode = byteCases.map(h => ({ input: ['base64_encode', h], expected: hex(b64(h)) }));
const decode = byteCases.map(h => ({ input: ['base64_decode', b64(h)], expected: h }));
const numbers = [0, 1, 192, 256, 258, 65537].map(n => {
  const s = n.toString(16);
  return [n, n ? s.padStart(s.length + s.length % 2, '0') : ''];
});
function python({ scope, kind, text }) {
  if (kind === 'Call' && text === 's.encode(encoding, errors)') {
    return [
      ['encoding', 'Honor the explicit character encoding', 's.encode("utf-8", errors)',
        ['a', 'é', 'ñ'].map(s => ({ input: ['want_bytes', s, 'latin1', 'strict'], expected: Buffer.from(s, 'latin1').toString('hex') }))],
      ['errors', 'Honor the conversion error policy', 's.encode(encoding, "replace")',
        ['a', 'é', 'aδ'].map(s => ({ input: ['want_bytes', s, 'ascii', 'ignore'], expected: hex(s.replace(/[^\x00-\x7f]/g, '')) }))],
    ];
  }
  if (kind === 'Call' && text === 'base64.urlsafe_b64encode(string)') {
    return [['url-encode', 'Emit the URL-safe Base64 alphabet', 'base64.b64encode(string)', encode]];
  }
  if (kind === 'Call' && text === 'base64.urlsafe_b64decode(string)') {
    return [['url-decode', 'Accept the URL-safe Base64 alphabet', 'base64.b64decode(string)', decode]];
  }
  if (kind === 'AugAssign' && scope === 'base64_decode') {
    return [
      ['decode-padding', 'Restore omitted padding before decoding', 'string += b""', decode],
      ['decode-padding', 'Restore omitted padding before decoding', 'string += b"=" if len(string) % 4 == 3 else b""', decode],
    ];
  }
  if (kind !== 'Return') return [];
  if (scope === 'int_to_bytes') return [
    ['int-order', 'Encode unsigned integers in big-endian order', text + '[::-1]',
      numbers.map(([n, h]) => ({ input: [scope, n], expected: h }))],
    ['strip', 'Remove leading zero bytes from encoded integers', 'return _int_to_bytes(num)',
      numbers.map(([n, h]) => ({ input: [scope, n], expected: h }))],
  ];
  if (scope === 'bytes_to_int') return [
    ['int-decode', 'Decode unsigned integers in big-endian order', 'return int.from_bytes(bytestr, "little")',
      numbers.map(([n, h]) => ({ input: [scope, h], expected: n }))],
    ['align', 'Align short byte strings to the least significant end', text.replace('rjust', 'ljust'),
      numbers.map(([n, h]) => ({ input: [scope, h], expected: n }))],
  ];
  return [];
}

export function generate(plan, content) {
  assert.equal(digest(content), plan.sources[0][1]);
  const lines = content.split('\n');
  const cases = [];
  for (const site of plan.rows) {
    const rules = site.path.endsWith('.go') ? go(site) : python(site);
    for (const [obligation, contract, replacement, candidates] of rules) {
      const line = lines[site.line - 1];
      assert.ok(site.line === site.end && line.split(site.text).length === 2 && replacement !== site.text);
      const modified = [...lines];
      modified[site.line - 1] = line.replace(site.text, () => replacement);
      const source = modified.join('\n');
      cases.push({ obligation, contract, site: site.id, patch: [site.text, replacement],
        candidates, source, mutation: digest(source) });
    }
  }
  assert.ok(cases.length && new Set(cases.map(c => c.mutation)).size === cases.length);
  return cases;
}
