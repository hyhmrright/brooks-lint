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
    "gcache": ("lru.go", "func (c *LRUCache) Purge() {",
               "c.purgeVisitorFunc = nil", """
    var seen []interface{}
    c := New(2).LRU().PurgeVisitorFunc(func(k, v interface{}) {
        seen = append(seen, k)
    }).Build()
    for _, key := range []string{"first","second"} {
        if err := c.Set(key, 1); err != nil { t.Fatal(err) }
        c.Purge()
    }
    if len(seen) != 2 || seen[0] != "first" || seen[1] != "second" {
        t.Fatalf("wrong visits: %v", seen)
    }
""", "wrong visits: [first]"),
    "redblacktree": ("serialization.go", "tree.Clear()",
                     "tree.Comparator = utils.StringComparator", """
    tree := NewWith(func(a, b interface{}) int {
        x, y := a.(string), b.(string)
        if x > y { return -1 }
        if x < y { return 1 }
        return 0
    })
    tree.Put("old", 0)
    if err := tree.FromJSON([]byte(`{"b":1}`)); err != nil { t.Fatal(err) }
    tree.Put("a", 2)
    if keys := tree.Keys(); len(keys) != 2 || keys[0] != "b" || keys[1] != "a" {
        t.Fatalf("wrong order: %v", keys)
    }
""", "wrong order: [a b]"),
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
                if p == "gcache":
                    before, after = src.split(sig)
                    anchor = "defer c.mu.Unlock()"
                    assert anchor in after.split("\n}", 1)[0]
                    src = before + sig + after.replace(anchor, anchor + "\n defer func() { " + fault + " }()", 1)
                else:
                    src = src.replace(sig, sig + "\n" + fault)
                file.write_text(src)
                changed = suite(root)
                assert clean.keys() == changed.keys()
            probe.write_text(f'package {p}\nimport "testing"\nfunc TestIndependent(t *testing.T) {{\n' + body + '}\n')
            out = run(root, "go", "test", "-count=1", "-run", "^TestIndependent$", ".", code=int(planted))
            assert not planted or marker in out.stdout
            probe.unlink()
        return clean, changed


def main():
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


if __name__ == "__main__":
    main()
