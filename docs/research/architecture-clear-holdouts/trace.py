"""Post-generation diagnostic only. Run in clean copies without probes or faults."""
import csv
import contextlib
import io
from pathlib import Path
import shutil
import sys
import tempfile

with contextlib.redirect_stdout(io.StringIO()):
    from replay import cases, run

writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(["submission", "calls", "distinguishing_state"])
for patch in sorted(Path(".").glob("round*/*/*/candidate.patch")):
    p = patch.parent.parent.name
    name, sig, *_ = cases[p]
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder) / p
        shutil.copytree(p, root)
        run(root, "git", "apply", str(patch.resolve()))
        source = root / name
        text = source.read_text()
        assert text.count(sig) == 1
        code = ('defer func() { println("CLEAR_CHECK", c.OnEvicted != nil) }()'
                if p == "lru" else 'println("CLEAR_CHECK", !addNodesToFreelist && t.length != 0)')
        source.write_text(text.replace(sig, sig + "\n" + code + "\n"))
        lines = run(root, "go", "test", "-v", "-count=1", ".").stdout.splitlines()
        states = [line for line in lines if line.startswith("CLEAR_CHECK ")]
        writer.writerow([patch.parent, len(states), states.count("CLEAR_CHECK true")])
