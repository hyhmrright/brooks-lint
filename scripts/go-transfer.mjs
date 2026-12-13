// Frozen inputs selected before model collection. Patches are reviewed literals.
export const transfer = [
  {
    repo: 'lithammer/dedent', commit: 'c4ebb33feb254d83e0d7b879c6fed6f310a24d71',
    files: {
      'dedent.go': '92134cd989b394987f52fc2317012e6a71eb77c5b9dc08978a7f4414c6f9063a',
      'dedent_test.go': '3b095c0d3604df72fc1641c26743cf093c63f828e729136001c8cc8d8d915576',
    },
    control: 'incompatible',
    failure: { name: 'TestDedentPreserveMarginTabs', location: 'dedent_test.go:119', message: '' },
    probes: [
      ['shrink', 'strings.HasPrefix(margin, indent[1])', 'false', 'Dedent("    a\\n  b")', '  a\nb'],
      ['ascending', 'strings.HasPrefix(margin, indent[1])', 'false', 'Dedent("  a\\n    b")', 'a\n  b'],
      ['incompatible', 'margin = ""\n\t\t\tbreak', 'break', 'Dedent("  a\\n\\tb")', '  a\n\tb'],
    ],
  },
  {
    repo: 'MakeNowJust/heredoc', commit: '096500dcd94b7b79e08cc414a3a1e50ccabbf424',
    files: {
      'heredoc.go': '70618846b6d1ef4b45364499b402ef81748966ce1c214b50ad983a9be3af6171',
      'heredoc_test.go': '1a338bf4bcd5e12fb0a52fc7d24b4e2da258ab5db1e59e8822666291c77314d0',
    },
    control: 'first-line',
    failure: { name: 'TestDoc', location: 'heredoc_test.go:49', message: 'tests[2] failed:' },
    probes: [
      ['spaces', "case ' ', '\\t':", "case '\\t':", 'Doc("\\n    a\\n  b")', '  a\nb'],
      ['tabs', "case ' ', '\\t':", "case '\\t':", 'Doc("\\n\\ta\\n\\tb")', 'a\nb'],
      ['first-line', 'skipFirstLine = true', 'skipFirstLine = false', 'Doc("a\\n  b")', 'a\nb'],
    ],
  },
  {
    repo: 'mitchellh/go-wordwrap', commit: 'ecf0936a077a4bd73a1cc2ac5c370f2b55618d62',
    files: {
      'wordwrap.go': 'a924b1cb3b0e04c603019e608d3196275cea56bbd1aab82af04d0996fb7a86ee',
      'wordwrap_test.go': '95bc47660b53a35b57324415cbc782649845f2580c157ee51cbc3f36af86a4bf',
    },
    control: 'nbsp',
    failure: { name: 'TestWrapString', location: 'wordwrap_test.go:96', message: 'Case 5 Input:' },
    probes: [
      ['supplementary', 'wordBufLen++', 'wordBufLen++; if char > 0xffff { wordBufLen++ }', 'WrapString("a 𐐀b", 4)', 'a 𐐀b'],
      ['bmp', 'wordBufLen++', 'wordBufLen++; if char > 0xffff { wordBufLen++ }', 'WrapString("a ab", 4)', 'a ab'],
      ['nbsp', ' && char != nbsp', '', 'WrapString("ab cd", 3)', 'ab cd'],
    ],
  },
];

// The Go APIs differ in treatment of the initial LF. Compare only the body
// on two or more nonempty ASCII lines with positive space indentation.
export function commonMargin(row, votes) {
  if (row.outcome !== 'escape' || votes.length !== 3 || new Set(votes).size !== 2
      || !votes.every(v => ['warning', 'suggestion'].includes(v))) return null;
  const index = transfer.findIndex(p => p.commit === row.source);
  const api = ['Dedent', 'Doc'][index];
  if (!api || row.args.length !== 1) return null;
  const call = row.args[0].match(/^(Dedent|Doc)\(("(?:[^"\\]|\\n)*")\)$/);
  if (!call || call[1] !== api) return null;
  const input = JSON.parse(call[2]);
  if (api === 'Doc' && !input.startsWith('\n')) return null;
  const lines = (api === 'Doc' ? input.slice(1) : input).split('\n');
  if (lines.length < 2 || !lines.every(line => /^ +[a-zA-Z]+$/.test(line))) return null;
  const margin = Math.min(...lines.map(line => line.search(/[^ ]/)));
  const expected = lines.map(line => line.slice(margin)).join('\n');
  return row.baseline === expected && row.changed === lines.join('\n') ? 'warning' : null;
}

// Add the same assertion to the static review and the opt-in execution.
// Only the test suite changes. The original sources stay pinned.
export function guardedProjects() {
  return transfer.map(project => {
    const [id, from, to, expression, expected] = project.probes[0];
    const pkg = Object.keys(project.files)[0].split('.')[0];
    const content = `package ${pkg}

import "testing"

func TestAdditional(t *testing.T) {
	if got, want := ${expression}, ${JSON.stringify(expected)}; got != want {
		t.Errorf("got %q, want %q", got, want)
	}
}
`;
    return { ...project, extraTest: { path: 'additional_test.go', content },
      probes: [[id, from, to, expression, expected]], control: id,
      failure: { name: 'TestAdditional', location: 'additional_test.go:7', message: 'got ' } };
  });
}
