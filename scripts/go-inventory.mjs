// Two independently editable rune writes, including identical observable failures.
const setup = 'enc, _ := NewEncoding("αβ")';
const narrow = index => {
  const rune = 'e.alphabet[' + index + ']';
  return ['res.WriteRune(' + rune + ')', 'res.WriteRune(rune(byte(' + rune + ')))'];
};
export const inventoryPanel = [{
  repo: 'eknkc/basex', commit: 'c851e9fb0acb284cea175fa4f49447ed4c5c222c',
  files: {
    'basex.go': 'cc358fba58dad22ab3c03d047491785c4d51c67c0864d1950eca8fc16ca6622f',
    'basex_test.go': 'c19e8d92e93d93cb82713c5d252b668d03e9afd85fdb07560e23cf42d4930deb',
  },
  target: 'digit', control: 'duplicate',
  failure: { name: 'Test_AmbiguousAlphabet', location: 'basex_test.go:170',
    message: 'Expected {Ambiguous alphabet.} got {duplicate}.' },
  probes: [
    ['digit', ...narrow('digits[q]'), 'enc.Encode([]byte{1})', 'β', setup],
    ['digit', ...narrow('digits[q]'), 'enc.Encode([]byte{2})', 'βα', setup],
    ['digit', ...narrow('digits[q]'), 'enc.Encode([]byte{0})', 'α', setup],
    ['prefix', ...narrow('0'), 'enc.Encode([]byte{0, 1})', 'αβ', setup],
    ['prefix', ...narrow('0'), 'enc.Encode([]byte{1})', 'β', setup],
    ['duplicate', '"Ambiguous alphabet."', '"duplicate"', 'err.Error()', 'Ambiguous alphabet.',
      '_, err := NewEncoding("001")'],
  ],
}];

// Reviewed after collection. Distinguish API-specific faults from a shared
// mutation affecting both branches, even if the outputs happen to coincide.
export function inventoryFollowup([camel, distance]) {
  const separator = "v == '_' || v == ' ' || v == '-' || v == '.'";
  const repeated = ['first-value', 'uppercaseAcronym.Store(key, val)', 'uppercaseAcronym.LoadOrStore(key, val)'];
  return [
    { ...camel, probes: [
      ['lower-digit', 'capNext = true', 'capNext = initCase', 'ToLowerCamel("numbers2and")', 'numbers2And'],
      ...['ToCamel', 'ToLowerCamel'].flatMap((api, i) => {
        const guard = i ? 'initCase' : '!initCase';
        const first = i ? 'a' : 'A';
        return [
          ['digit-' + api, 'capNext = true', 'capNext = !hasAcronym || ' + guard,
            api + '("a2b")', first + '2B', 'ConfigureAcronym("a2b", "a2b")'],
          ['digit-' + api, 'capNext = true', 'capNext = !hasAcronym || ' + guard,
            api + '("X")', first + 'b2Cd', 'ConfigureAcronym("X", "ab2cd")'],
          ['separator-' + api, 'capNext = ' + separator, 'capNext = (!hasAcronym || ' + guard + ') && (' + separator + ')',
            api + '("a-b")', first + 'B', 'ConfigureAcronym("a-b", "a-b")'],
          ['separator-' + api, 'capNext = ' + separator, 'capNext = (!hasAcronym || ' + guard + ') && (' + separator + ')',
            api + '("X")', first + 'bCd', 'ConfigureAcronym("X", "ab-cd")'],
        ];
      }),
    ] },
    { ...camel, mutate: 'acronyms.go', probes: [
      [...repeated, 'ToCamel("API")', 'API', 'ConfigureAcronym("API", "api"); ConfigureAcronym("API", "API")'],
      [...repeated, 'ToCamel("ZZ")', 'Xy', 'ConfigureAcronym("ZZ", "ab"); ConfigureAcronym("ZZ", "xy")'],
    ] },
    { ...distance, probes: [
      ['allocated-row', 'x[i] = T(i)', 'if lenS1+1 <= minLengthThreshold { x[i] = T(i) }',
        'ComputeDistance("b' + 'a'.repeat(31) + '", "' + 'a'.repeat(31) + 'c")', 2],
    ] },
  ];
}

// Fixed probes for later verification, kept out of the frozen blind panel.
const sorted = `ordered := append([]rune(nil), runes...)
for i := range ordered {
  for j := i; j > 0 && ordered[j] < ordered[j-1]; j-- {
    ordered[j], ordered[j-1] = ordered[j-1], ordered[j]
  }
}`;
const decodeBytes = ['runes := []rune(source)',
  'runes := make([]rune, len(source)); for i := range runes { runes[i] = rune(source[i]) }'];
const duplicate = ['; ok {', '; ok && runes[i] < 128 {'];
export const basexFollowup = [{ ...inventoryPanel[0], probes: [
  ['encode-order', 'return &Encoding{', sorted + '; runes = ordered; return &Encoding{',
    'func() string { e, _ := NewEncoding("10"); return e.Encode([]byte{1}) }()', '0'],
  ['decode-order', 'return &Encoding{', sorted + '; for i, r := range ordered { runeMap[r] = i }; return &Encoding{',
    'func() string { e, _ := NewEncoding("10"); b, _ := e.Decode("0"); return string(b) }()', '\x01'],
  ...['0', 'a'].map(first => ['digit', ...narrow('digits[q]'),
    'func() string { e, _ := NewEncoding("' + first + '😀"); return e.Encode([]byte{1}) }()', '😀']),
  ['decode-bytes', ...decodeBytes,
    'func() string { e, _ := NewEncoding("0😀"); b, err := e.Decode("😀"); if err != nil { return err.Error() }; return string(b) }()', '\x01'],
  ['decode-bytes', ...decodeBytes,
    'func() string { e, _ := NewEncoding("a😀"); _, err := e.Decode("😀"); if err != nil { return err.Error() }; return "ok" }()', 'ok'],
  ['unicode-duplicate', ...duplicate,
    'func() string { _, err := NewEncoding("a😀😀"); if err != nil { return err.Error() }; return "accepted" }()', 'Ambiguous alphabet.'],
  ['encode-bytes', 'res.WriteRune(e.alphabet[digits[q]])',
    'res.WriteRune(rune(string(e.alphabet)[digits[q]]))',
    'func() string { e, _ := NewEncoding("aé"); return e.Encode([]byte{1}) }()', 'é'],
  ['lookup-bytes', 'return &Encoding{',
    'runeMap = make(map[rune]int); for i := 0; i < len(alphabet); i++ { runeMap[rune(alphabet[i])] = i }; return &Encoding{',
    'func() string { e, _ := NewEncoding("aé"); b, _ := e.Decode("é"); return h.EncodeToString(b) }()', '01'],
  ['unicode-duplicate', ...duplicate,
    'func() string { _, err := NewEncoding("aéé"); if err != nil { return err.Error() }; return "" }()', 'Ambiguous alphabet.'],
] }];
