"""Post-generation diagnostic counts on unmutated suites, separate from scoring."""
import csv
from pathlib import Path
import shutil
import sys
import tempfile

from replay import cases, run


def instrument(root, project):
    name, anchor, *_ = cases[project]
    path = root / name
    source = path.read_text()
    assert source.count(anchor) == 1
    if project == "gcache":
        # The lock serializes these observations for each receiver.
        source = source.replace("type LRUCache struct {", "type LRUCache struct {\nobservedPurge bool", 1)
        prefix, body = source.split(anchor)
        lock = "defer c.mu.Unlock()"
        assert lock in body.split("\n}", 1)[0]
        snippet = """
        if c.purgeVisitorFunc != nil && len(c.items) > 0 {
            println("VISIT", c.observedPurge)
            c.observedPurge = true
        }
        """
        source = prefix + anchor + body.replace(lock, lock + snippet, 1)
    else:
        if '"reflect"' not in source:
            source = source.replace('import (', 'import (\n"reflect"', 1)
        snippet = """
        if reflect.ValueOf(tree.Comparator).Pointer() != reflect.ValueOf(utils.StringComparator).Pointer() {
            println("CUSTOM")
        }
        """
        source = source.replace(anchor, anchor + snippet)
    path.write_text(source)


writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(["submission", "populated_purges_with_visitor", "repeat_receiver", "nondefault_comparator"])
for patch in sorted(Path(".").glob("round*/*/*/candidate.patch")):
    p = patch.parent.parent.name
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder) / p
        shutil.copytree(p, root)
        run(root, "git", "apply", str(patch.resolve()))
        instrument(root, p)
        lines = run(root, "go", "test", "-v", "-count=1", ".").stdout.splitlines()
        if p == "gcache":
            visits = [line for line in lines if line.startswith("VISIT ")]
            writer.writerow([patch.parent, len(visits), visits.count("VISIT true"), ""])
        else:
            writer.writerow([patch.parent, "", "", lines.count("CUSTOM")])
