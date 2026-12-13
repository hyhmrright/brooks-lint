// Independent of the guide edits. Keep expectations out of model prompts.
const reset = ['column = 0', 'if output != nil { column = 0 }'];
const center = 'func Center(str string, length int, pad string) string {\n\tl := Len(str)';
const units = [center, center + '; for _, r := range str { if r > 0xffff { l++ } }'];
export const independent = {
  repo: 'huandu/xstrings', commit: '4228add9c5dfff66708a1af68a998e6f28fa8a29',
  files: {
    'format.go': '5cd0224398e4c0ce709c7dd7b5a47912d5ed9b6780b24c9ed31e0d25d6df837f',
    'count.go': '69dbbbdbd82df544c71076eb4694de45e554996a466ce4dc0be1bd737916595c',
    'common.go': 'ccf4fc571c1c9c4ce41e698403607abb32237bc623b216d4223233d60bdc728d',
    'stringbuilder.go': '334b9cb1ca268df4eaa6f04af6b26ff64798cf08b372ea7d47b7ed86c6ef4650',
    'format_test.go': 'e148ae0d60b3b72b1a33cb4106f9f5338231ca5419d41c4e631eef76cfc979af',
    'util_test.go': '7ded415f6972804ab725e43b044ca394a8903d0f5170f609a58936f1f1160e5c',
  },
  control: 'cr',
  failure: { name: 'TestExpandTabs', location: 'util_test.go:22', message: 'case fails.' },
  probes: [
    ['reset', ...reset, 'ExpandTabs("ab\\nx\\t!", 4)', 'ab\nx   !'],
    ['reset-late', ...reset, 'ExpandTabs("a\\tb\\nx\\t!", 4)', 'a   b\nx   !'],
    ['units', ...units, 'Center("😀", 6, "ab")', 'ab😀aba'],
    ['units-exact', ...units, 'Center("😀", 1, "ab")', '😀'],
    ['wide', 'column += RuneWidth(r)', 'if output != nil && r > 0xffff { column++ } else { column += RuneWidth(r) }',
      'ExpandTabs("a\\t😀b\\t", 4)', 'a   😀b '],
    ['cr', "if r == '\\n' {", "if r == '\\n' || r == '\\r' {", 'ExpandTabs("a\\rb\\tc", 4)', 'a\rb  c'],
  ],
};

// Additional reviewed examples after open discovery. Never compile model calls.
export function followup([camel]) {
  const operators = [
    ['configured-digit', 'capNext = true', 'capNext = !hasAcronym', 'a2b', 'A2B'],
    ['configured-separator', "capNext = v == '_' || v == ' ' || v == '-' || v == '.'",
      "capNext = !hasAcronym && (v == '_' || v == ' ' || v == '-' || v == '.')", 'a_b', 'AB'],
  ];
  return [{ ...camel, probes: [
    ['lower-digit', 'capNext = true', 'capNext = initCase', 'ToLowerCamel("foo2bar")', 'foo2Bar'],
    ...operators.flatMap(([id, from, to, value, expected]) => ['ToCamel', 'ToLowerCamel'].map(api =>
      [id, from, to, api + '("x")', api === 'ToCamel' ? expected : 'a' + expected.slice(1),
        'ConfigureAcronym("x", "' + value + '")'])),
    ...['ToCamel', 'ToLowerCamel'].map(api => ['trim-lookup',
      's = strings.TrimSpace(s)\n\tif s == "" {\n\t\treturn s\n\t}\n\ta, hasAcronym := uppercaseAcronym.Load(s)',
      'a, hasAcronym := uppercaseAcronym.Load(s)\n\ts = strings.TrimSpace(s)\n\tif s == "" { return s }',
      api + '(" XYZ ")', api === 'ToCamel' ? 'XYz' : 'xYz', 'ConfigureAcronym("XYZ", "xYz")']),
  ] }];
}
