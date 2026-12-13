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


def replay(repo, root, inputs=None):
    source = snapshot(repo, 'snake.go', 'dedbdf4bffb7c18f203e4a1d8f339f312970cee007ebe3df696b99ab1b52a9f1')
    tests = snapshot(repo, 'snake_test.go', '99be6c7739241f0edac8d9a4a7c061acccdbf34ad77399eb695e4f9529044b2d')
    (root / 'snake_test.go').write_text(tests)
    inputs = [] if inputs is None else inputs
    if not isinstance(inputs, list) or len(inputs) > 1000:
        raise ValueError("Invalid input count")
    for row in inputs:
        if (not isinstance(row, list) or len(row) != 4 or not isinstance(row[3], bool)
                or not all(isinstance(s, str) and len(s.encode()) <= 512 for s in row[:3])
                or len(row[1].encode()) != 1):
            raise ValueError("Invalid input")
    data = [dict(Input=s, Separator=d, Ignore=ignore, Mode=mode) for s, d, ignore, mode in inputs]
    (root / 'inputs.json').write_text(json.dumps(data))
    calls = ', '.join(row[2] for row in EDITS)
    (root / 'probe_test.go').write_text("""package strcase
import ("encoding/json"; "fmt"; "testing"; "os")
func show(s string) string { return ToScreamingDelimited(s, '.', "", true) }
func TestOutputs(t *testing.T) {
    values := []string{""" + calls + """}
    var inputs []struct { Input, Separator, Ignore string; Mode bool }
    raw, err := os.ReadFile("inputs.json")
    if err != nil { t.Fatal(err) }
    if err := json.Unmarshal(raw, &inputs); err != nil { t.Fatal(err) }
    for _, v := range inputs {
        values = append(values, ToScreamingDelimited(v.Input, v.Separator[0], v.Ignore, v.Mode))
    }
    data, err := json.Marshal(values)
    if err != nil { t.Fatal(err) }
    fmt.Println(string(data))
}
""")
    names, baseline = observe(root, source)
    if baseline[:len(EDITS)] != [row[3] for row in EDITS] or len(baseline) != len(EDITS) + len(inputs):
        raise ValueError(baseline)
    changes = []
    for i, (old, new, _, _, expected) in enumerate(EDITS):
        if source.count(old) != 1:
            raise ValueError(old)
        current, outputs = observe(root, source.replace(old, new))
        if current != names or len(outputs) != len(baseline) or outputs[i] != expected or expected == baseline[i]:
            raise ValueError((current, i, outputs))
        changes.append({j + 1: v for j, v in enumerate(outputs) if v != baseline[j]})
    result = dict(tests=names, baseline=baseline, changes=changes)
    if inputs:
        result["inputs"] = inputs
    return result


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        inputs = json.load(sys.stdin) if sys.argv[2:] == ["--inputs"] else None
        print(json.dumps(replay(sys.argv[1], Path(tmp), inputs), indent=2))
