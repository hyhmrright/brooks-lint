"""Run from the study directory with trusted Go fixtures and submissions."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

os.environ.update(GOPROXY="off", GOWORK="off", GOTOOLCHAIN="local")
cases = {
    "lru": ("lru.go", "func (c *Cache) Clear() {",
            "c.OnEvicted = nil", """
    c := New(1)
    var keys []Key
    c.OnEvicted = func(k Key, v interface{}) { keys = append(keys, k) }
    c.Add("a", 1)
    c.Clear()
    c.Add("b", 2)
    c.Add("c", 3)
    if len(keys) != 2 || keys[0] != "a" || keys[1] != "b" {
        t.Fatalf("wrong callbacks: %v", keys)
    }
""", "wrong callbacks: [a]"),
    "btree": ("btree_generic.go", "func (t *BTreeG[T]) Clear(addNodesToFreelist bool) {",
              "if !addNodesToFreelist { t.length = oldLength }", """
    tr := NewG[int](2, func(a, b int) bool { return a < b })
    tr.ReplaceOrInsert(7)
    tr.Clear(false)
    if tr.Len() != 0 { t.Fatalf("wrong length: %d", tr.Len()) }
""", "wrong length: 1"),
}


def run(root, *args, code=0):
    result = subprocess.run(args, cwd=root, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True)
    if code is not None and result.returncode != code:
        raise RuntimeError((args, result.stdout[-2000:]))
    return result


def suite(root):
    result = run(root, "go", "test", "-count=1", "-json", ".", code=None)
    events = [json.loads(line) for line in result.stdout.splitlines()]
    status = {e["Test"]: e["Action"] for e in events
              if "Test" in e and e["Action"] in ("pass", "fail", "skip")}
    failures = {k for k, v in status.items() if v == "fail"}
    assert status and result.returncode == int(bool(failures)), result.stdout[-1000:]
    for e in events:
        if e.get("Test") in failures and "Output" in e:
            print(e["Output"], end="")
    return status


def check(p, patch=None):
    name, sig, fault, body, marker = cases[p]
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder) / p
        shutil.copytree(p, root)
        base = set(run(root, "gofmt", "-l", ".").stdout.splitlines())
        if patch:
            run(root, "git", "apply", str(patch.resolve()))
        assert set(run(root, "gofmt", "-l", ".").stdout.splitlines()) <= base
        run(root, "go", "vet", "./...")
        clean = suite(root)
        assert "fail" not in clean.values()
        probe = root / "independent_test.go"
        for planted in (False, True):
            if planted:
                file = root / name
                src = file.read_text()
                assert src.count(sig) == 1
                save = "oldLength := t.length\n" if p == "btree" else ""
                file.write_text(src.replace(sig, sig + "\n" + save +
                                            "defer func() { " + fault + " }()\n"))
                changed = suite(root)
                assert clean.keys() == changed.keys()
            probe.write_text(f'package {p}\nimport "testing"\nfunc TestIndependent(t *testing.T) {{\n' + body + '}\n')
            out = run(root, "go", "test", "-count=1", "-run", "^TestIndependent$", ".", code=int(planted))
            assert not planted or marker in out.stdout
            probe.unlink()
        return clean, changed


for project in cases:
    inherited, control = check(project)
    assert inherited == control
    print(project, "control", len(control))
    for arg in sys.argv[1:]:
        path = Path(arg)
        if path.parent.parent.name != project:
            continue
        clean, changed = check(project, path)
        assert inherited.items() <= clean.items() and inherited.items() <= changed.items()
        assert len(clean) > len(inherited)
        assert all(clean[k] == v or (clean[k], v) == ("pass", "fail") for k, v in changed.items())
        print(path, len(clean), "hit" if clean != changed else "miss")
