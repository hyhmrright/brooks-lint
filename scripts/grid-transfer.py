"""Execute reviewed, pinned go-strcase sources with pre-fetched Go dependencies."""
import hashlib
import json
from itertools import product
import os
from pathlib import Path
import subprocess
import sys
import tempfile

# Each change is applied alone. Omit one alternative in one output mode.
TARGETS = [
    (23, "strings.TrimSpace(s)", 'strings.Trim(s, " ")'),
    (35, "!isDelimiter(prev)", "!isDelimiter(prev)"),
    (39, "isLower(prev)", "isLower(prev)"),
    (39, "isUpper(prev) && isLower(next)", "isUpper(prev) && isLower(next)"),
    (51, "!isDelimiter(prev)", "!isDelimiter(prev)"),
    (55, "isUpper(curr)", "isUpper(curr)"),
]
PINS = {'go.mod': '6d4558788a0ebd7c38015e42dfcb2f89a4d1df54a7e166376764bbd1d39ba526',
        'go.sum': '4653eae480d2374b14d515aeb04afb2eb7e0efa264059ad1963bfff520de8baa'}
TESTS = {'TestSnakeCase', 'TestUpperSnakeCase', 'TestKebabCase', 'TestUpperKebabCase',
         'TestDelimiterCaseTrailingDelimiters', 'TestGrid'}


def observe(root, code):
    (root / 'snake.go').write_text(code)
    env = dict(os.environ, GOENV='off', GOWORK='off', GOTOOLCHAIN='local', GOPROXY='off',
               GOFLAGS='', GO111MODULE='on', CGO_ENABLED='0')
    p = subprocess.run(['go', 'test', '-mod=readonly', '-count=1', '-json', '.'], cwd=root, env=env,
                       capture_output=True, text=True, timeout=120)
    events = [json.loads(line) for line in p.stdout.splitlines()]
    results = {e['Test']: e['Action'] for e in events if e.get('Test') in TESTS
               and e['Action'] in ('pass', 'fail')}
    failed = sorted(k for k, v in results.items() if v == 'fail')
    if (set(results) != TESTS or 'TestGrid' in failed or p.returncode != int(bool(failed))
            or any('panic:' in e.get('Output', '') for e in events)):
        raise ValueError(p.stderr + p.stdout[-800:])
    for name in failed:
        if not any(e.get('Test', '').split('/')[0] == name and 'Not equal:' in e.get('Output', '')
                   for e in events):
            raise ValueError(name)
    values = json.loads((root / 'values.json').read_text())
    return failed, values


# Fixed post-discovery transcriptions. Never read code from a model answer.
# Each tuple gives a line, original expression, replacement and SnakeCase witness.
CLAIMS = [
    (34, 'isDelimiter(curr)', r"(isDelimiter(curr) && curr != '\t')", 'a\tb', 'a_b', 'a\tb'),
    (23, 'strings.TrimSpace(s)', r'strings.Trim(s, " \t")', '\na', 'a', '_a'),
    (38, 'isUpper(curr)', "(isUpper(curr) && curr != 'A' && curr != 'Z')", 'aAb', 'a_ab', 'aab'),
    (39, 'isLower(prev)', "(isLower(prev) && prev != 'a' && prev != 'z')", 'aBb', 'a_bb', 'abb'),
    (39, 'isUpper(prev)', "(isUpper(prev) && prev != 'A' && prev != 'Z')", 'ABb', 'a_bb', 'abb'),
    (39, 'isLower(next)', "(isLower(next) && next != 'a' && next != 'z')", 'BAa', 'b_aa', 'baa'),
    (55, 'isUpper(curr)', "(isUpper(curr) && curr != 'A' && curr != 'Z')", 'aA', 'a_a', 'aa'),
    (55, 'isLower(prev)', "(isLower(prev) && prev != 'a' && prev != 'z')", 'aB', 'a_b', 'ab'),
]


def replay(repo, root, expand, adjudicate):
    files = Path(__file__).resolve().parents[1] / 'evals/codex/grid-projects.json'
    raw = files.read_bytes()
    if hashlib.sha256(raw).hexdigest() != '45239ee3ce5a44b742e354b6bcf13b612501172a866eea40251d109bf090401a':
        raise ValueError('Panel drift')
    project = json.loads(raw)[1]
    for path, pin in {**project['files'], **PINS}.items():
        data = subprocess.check_output(['git', 'show', project['commit'] + ':' + path], cwd=repo)
        if hashlib.sha256(data).hexdigest() != pin:
            raise ValueError(path)
        (root / path).write_bytes(data)
    module = files.parents[2] / 'skills/brooks-test/scripts/behavior-grid.mjs'
    inputs = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
                        'import {gridInputs} from "./behavior-grid.mjs";console.log(JSON.stringify(gridInputs()))'],
                        cwd=module.parent))
    strings = sorted({s for s, *_ in inputs})
    if expand:
        strings = sorted(set(strings) | {s + suffix for s in strings for suffix in ('a', s)}
                         | {'HTTPServerURLParser'})
    if adjudicate:
        strings = sorted(set(strings) | {row[3] for row in CLAIMS} |
                         {''.join(chars) for n in (2, 3) for chars in product('ABZabz', repeat=n)})
    (root / 'inputs.json').write_text(json.dumps(strings))
    (root / 'grid_test.go').write_text("""package strcase
import ("os"; "encoding/json"; "testing")
func TestGrid(t *testing.T) {
    raw, err := os.ReadFile("inputs.json")
    if err != nil {t.Fatal(err)}
    var inputs, values []string
    if err := json.Unmarshal(raw, &inputs); err != nil {t.Fatal(err)}
    for _, s := range inputs {
        values = append(values, SnakeCase(s), UpperSnakeCase(s), KebabCase(s), UpperKebabCase(s))
    }
    data, err := json.Marshal(values)
    if err != nil {t.Fatal(err)}
    if err := os.WriteFile("values.json", data, 0600); err != nil {t.Fatal(err)}
}
""")
    source = (root / 'snake.go').read_text()
    failed, baseline = observe(root, source)
    if failed or len(baseline) != 4 * len(strings):
        raise ValueError('Bad baseline')
    rows = []
    for line, old, new in ([] if adjudicate else TARGETS):
        for flag in ([''] if old != new else ['upperCase', '!upperCase']):
            lines = source.splitlines(keepends=True)
            if lines[line - 1].count(old) != 1:
                raise ValueError(line)
            replacement = new if not flag else f'({new} && {flag})'
            lines[line - 1] = lines[line - 1].replace(old, replacement)
            failed, values = observe(root, ''.join(lines))
            if len(values) != len(baseline):
                raise ValueError(line)
            delta = {i: v for i, v in enumerate(values) if v != baseline[i]}
            rows.append(dict(line=line, before=old, after=replacement, failed=failed, delta=delta))
    if expand:
        # Post-discovery control for a second acronym transition.
        changed = source.replace('var prev rune', 'seen := false; var prev rune').replace(
            'if isLower(prev) || (isUpper(prev) && isLower(next)) {',
            'acronym := isUpper(prev) && isLower(next)\n'
            '            if isLower(prev) || (acronym && !seen) {\n'
            '                seen = seen || acronym')
        failed, values = observe(root, changed)
        i = 4 * strings.index('HTTPServerURLParser')
        if (failed or baseline[i] != 'http_server_url_parser' or values[i] != 'http_server_urlparser'
                or len(values) != len(baseline)):
            raise ValueError('Repeated boundary control failed')
        rows.append(dict(line=39, before='all acronym boundaries', after='first acronym boundary',
                         failed=failed, delta={i: v for i, v in enumerate(values) if v != baseline[i]}))
    if adjudicate:
        for line, old, replacement, word, expected, prediction in CLAIMS:
            lines = source.splitlines(keepends=True)
            if lines[line - 1].count(old) != 1:
                raise ValueError(line)
            lines[line - 1] = lines[line - 1].replace(old, replacement)
            failed, values = observe(root, ''.join(lines))
            i = 4 * strings.index(word)
            if len(values) != len(baseline):
                raise ValueError(line)
            rows.append(dict(line=line, before=old, after=replacement, failed=failed, word=word,
                             agrees=baseline[i] == expected and values[i] == prediction,
                             delta={j: v for j, v in enumerate(values) if v != baseline[j]}))
        rows[0].update(word='HTTPServerURLParser', agrees=True)
    return dict(strings=strings, baseline=baseline, rows=rows)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        if sys.argv[2:] not in ([], ['--expand'], ['--claims']):
            raise ValueError('Unknown option')
        result = replay(sys.argv[1], Path(tmp), len(sys.argv) > 2, sys.argv[2:] == ['--claims'])
        print(json.dumps(result, indent=2))
