// Reviewed operators for the follow-up checks. Never compile report content.
import { fidelity } from './go-fidelity.mjs';
import { transfer } from './go-transfer.mjs';

const [camel, distance] = fidelity;
const utf16 = `units := func(s string) []rune {
  var out []rune
  for _, r := range s {
    if r < 0x10000 {
      out = append(out, r)
    } else {
      r -= 0x10000
      out = append(out, 0xd800 + (r >> 10), 0xdc00 + (r & 1023))
    }
  }
  return out
}
s1, s2 := units(a), units(b)`;

export const witnesses = [
  { ...camel, probes: [
    ['lower-digit', 'capNext = true', 'capNext = initCase', 'ToLowerCamel("a2b")', 'a2B'],
    ...['ToCamel', 'ToLowerCamel'].map(api => ['trim-lookup', 's = strings.TrimSpace(s)\n\tif s == "" {\n\t\treturn s\n\t}\n\ta, hasAcronym := uppercaseAcronym.Load(s)',
      'a, hasAcronym := uppercaseAcronym.Load(s)\n\ts = strings.TrimSpace(s)\n\tif s == "" { return s }',
      api + '(" PostgreSQL ")', api === 'ToCamel' ? 'PostgreSQL' : 'postgreSQL',
      'ConfigureAcronym("PostgreSQL", "PostgreSQL")']),
  ] },
  { ...camel, mutate: 'acronyms.go', probes: [
    ['first-value', 'uppercaseAcronym.Store(key, val)', 'uppercaseAcronym.LoadOrStore(key, val)',
      'ToCamel("API")', 'Xyz', 'ConfigureAcronym("API", "api"); ConfigureAcronym("API", "xyz")'],
  ] },
  { ...distance, probes: [
    ['empty-right-runes', 'return utf8.RuneCountInString(a)', 'return len(a)', 'ComputeDistance("é", "")', 1],
    ['utf16', 's1 := []rune(a)\n\ts2 := []rune(b)', utf16, 'ComputeDistance("😀", "a")', 1],
  ] },
  { ...transfer[1], probes: [
    ['retain-min', '} else if indentSize < minIndentSize {', '} else if minIndentSize == maxInt {',
      'Doc("\\n\\t\\tA\\n\\tB\\n")', '\tA\nB\n'],
    ['retain-min', '} else if indentSize < minIndentSize {', '} else if minIndentSize == maxInt {',
      'Doc("\\n\\t\\ta\\n\\tb")', '\ta\nb'],
  ] },
];
