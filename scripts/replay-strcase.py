"""Post-discovery check of reviewed changes in the pinned strcase snapshot."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

# In report order. No report text or supplied patch is evaluated.
EDITS = [
    ('strings.TrimSpace(s)', 'strings.Trim(s, " ")', r'''ToDelimited("\ta\t", '@')''', 'a', '\ta\t'),
    ("v <= 'Z'", "v < 'Z'", 'ToSnake("Z")', 'z', 'Z'),
    ("v <= 'z'", "v < 'z'", 'ToScreamingSnake("z")', 'Z', 'z'),
    ('nextIsLow || nextIsNum', 'nextIsLow || nextIsNum && !screaming', 'show("A1")', 'A.1', 'A1'),
    ('nextIsCap || nextIsNum', 'nextIsCap || nextIsNum && !screaming', 'show("a1")', 'A.1', 'A1'),
    ('nextIsCap || nextIsLow', 'nextIsCap && !screaming || nextIsLow', 'show("1A")', '1.A', '1A'),
    ('nextIsCap || nextIsLow', 'nextIsCap || nextIsLow && !screaming', 'show("1a")', '1.A', '1A'),
    ('prevIgnore := ignore', 'prevIgnore := false && ignore', 'ToSnakeWithIgnore(".aB", ".")', '.ab', '.a_b'),
    ('; prevIsCap {', '; prevIsCap && !screaming {', 'show("ABc")', 'A.BC', 'ABC'),
    (" || v == '.'", "", """ToDelimited("a.b", '@')""", 'a@b', 'a.b'),
    ("v == ' '", "v == ' ' && !screaming", 'show("a b")', 'A.B', 'A B'),
    ("v == '-'", "v == '-' && !screaming", 'show("a-b")', 'A.B', 'A-B'),
    ('!strings.ContainsAny(string(v), ignore)', "(v == '_' || !strings.ContainsAny(string(v), ignore))",
     """ToScreamingDelimited("a_b", '.', "_", true)""", 'A_B', 'A.B'),
]


def snapshot(repo, name, digest):
    rev = '531aaa44de12ec166ceb71d9bdad7c8295e4235f'
    data = subprocess.check_output(['git', 'show', rev + ':' + name], cwd=repo)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(name)
    return data.decode()


def observe(root, source):
    (root / 'snake.go').write_text(source)
    env = dict(os.environ, GOWORK='off', GOENV='off', GOPROXY='off', GOTOOLCHAIN='local',
               GOFLAGS='', GO111MODULE='off', CGO_ENABLED='0')
    log = subprocess.check_output(['go', 'test', '-count=1', '-v', '.'], cwd=root, env=env,
                                  text=True, timeout=90)
    tests = sorted(line.split()[2] for line in log.splitlines() if line.startswith('--- PASS: TestTo'))
    if len(set(tests)) != 8:
        raise ValueError(log)
    line, = [line for line in log.splitlines() if line.startswith('[')]
    return tests, json.loads(line)


def replay(repo, root):
    source = snapshot(repo, 'snake.go', 'dedbdf4bffb7c18f203e4a1d8f339f312970cee007ebe3df696b99ab1b52a9f1')
    tests = snapshot(repo, 'snake_test.go', '99be6c7739241f0edac8d9a4a7c061acccdbf34ad77399eb695e4f9529044b2d')
    (root / 'snake_test.go').write_text(tests)
    calls = ', '.join(row[2] for row in EDITS)
    (root / 'probe_test.go').write_text("""package strcase
import ("encoding/json"; "fmt"; "testing")
func show(s string) string { return ToScreamingDelimited(s, '.', "", true) }
func TestOutputs(t *testing.T) {
    data, err := json.Marshal([]string{""" + calls + """})
    if err != nil { t.Fatal(err) }
    fmt.Println(string(data))
}
""")
    names, baseline = observe(root, source)
    if baseline != [row[3] for row in EDITS]:
        raise ValueError(baseline)
    changes = []
    for i, (old, new, _, _, expected) in enumerate(EDITS):
        if source.count(old) != 1:
            raise ValueError(old)
        current, outputs = observe(root, source.replace(old, new))
        if current != names or outputs[i] != expected or expected == baseline[i]:
            raise ValueError((current, i, outputs))
        changes.append({j + 1: v for j, v in enumerate(outputs) if v != baseline[j]})
    return dict(tests=names, baseline=baseline, changes=changes)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        print(json.dumps(replay(sys.argv[1], Path(tmp)), indent=2))
