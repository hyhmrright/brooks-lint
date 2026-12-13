// Freeze target obligations and caught controls before autonomous discovery.
// These definitions are never included in the model's input.
export const fidelity = [
  {
    repo: 'iancoleman/strcase', commit: '531aaa44de12ec166ceb71d9bdad7c8295e4235f',
    files: {
      'camel.go': '038a86c6811d415f8448e8753ad21cff5b4fe61a2d77d07f25e098208059129f',
      'acronyms.go': '223bcaf80064c766e7fa920f62fffc36bd9a807d02a66d84ca5bcb3256d70a09',
      'camel_test.go': 'e535345275005fe145266f7c05487dd1be884047ae6f202c7baf03303dc44288',
    },
    target: 'lower-digit', control: 'upper-digit',
    failure: { name: 'TestToCamel', location: 'camel_test.go:51', message: '"numbers2And55with000"' },
    probes: [
      ['lower-digit', 'capNext = true', 'capNext = initCase', 'ToLowerCamel("x2y")', 'x2Y'],
      ['upper-digit', 'capNext = true', 'capNext = !initCase', 'ToCamel("x2y")', 'X2Y'],
    ],
  },
  {
    repo: 'agnivade/levenshtein', commit: 'c4a79bf73cac5f1534ba2bd5730d70ee6243ee9a',
    files: {
      'levenshtein.go': 'cc35b41c1bfd52ce8f1ba5845b4406603493c78d3d576c71e95036b648678009',
      'levenshtein_test.go': 'b96640ad838b61edf9e468657d79993ac4370e6e93975c806008549965ddd6a2',
    },
    target: 'empty-left-runes', control: 'above-uint16',
    failure: { name: 'TestDistanceAboveUint16', location: 'levenshtein_test.go:46', message: '65536:' },
    probes: [
      ['empty-left-runes', 'return utf8.RuneCountInString(b)', 'return len(b)', 'ComputeDistance("", "é")', 1],
      ['above-uint16', 'len(s2) > 65535', 'len(s2) > 65536', 'ComputeDistance("a", strings.Repeat("b", 65536))', 65536],
    ],
  },
];

// Keep the three deterministic tests intact. Remove benchmark-only imports
// and call the same package directly so the scoped files run offline.
export function distanceTests(text) {
  return text.split('// Benchmarks')[0]
    .replace('package levenshtein_test', 'package levenshtein')
    .replace(/^\t\w+ "github\.com\/.*"$/gm, '')
    .replaceAll('agnivade.ComputeDistance', 'ComputeDistance');
}
