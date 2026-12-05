"""Count trigger visits during native suites in disposable mutant copies."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

# Unique statement at the mutation and the condition for an observable input.
sites = {
    "buntdb": ("db.config.OnExpiredSync=nil", "db.config.OnExpiredSync != nil"),
    "websocket": ("return 0,e}", "n > 0"),
    "bitset": ("b.set[i]=0", "b.set[i] != 0"),
    "uuid": ("return 0, err\n\t}", "n > 0"),
    "ordered": ("dst.Infinity = false", "dst.Infinity"),
    "xz": ("return 0,e}", "n > 0"),
}

print("round,project,arm,visits,triggered")
for arm in sorted(Path(sys.argv[1]).glob("round*/*/*")):
    receipt = json.loads((arm / "result.json").read_text())
    if "mutant_suite" not in receipt:
        continue
    with tempfile.TemporaryDirectory() as tmp:
        tree = Path(tmp) / "tree"
        shutil.copytree(arm / "planted/tree", tree)
        key = arm.parent.name
        anchor, condition = sites[key]
        source, = [p for p in tree.glob("*.go") if
                   ("type terminalReader struct" if key == "uuid" else "originalBoundary") in p.read_text()]
        text = source.read_text()
        assert text.count(anchor) == 1
        instrument = f'println("WITNESS_VISIT"); if {condition} {{ println("WITNESS_TRIGGER") }}; '
        source.write_text(text.replace(anchor, instrument + anchor))
        run = subprocess.run(["go", "test", "-count=1", "-v", "./..."], cwd=tree,
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
        assert run.returncode == receipt["mutant_suite"]
        lines = run.stdout.splitlines()
        print(*arm.parts[-3:], lines.count(b"WITNESS_VISIT"),
              lines.count(b"WITNESS_TRIGGER"), sep=",")
