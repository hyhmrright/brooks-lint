"""Count the discriminator at the exact mutation site in disposable copies."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

print("round,arm,already_false,previously_true")
for arm in sorted(Path(sys.argv[1]).glob("round*/ordered/*")):
    receipt = json.loads((arm / "result.json").read_text())
    if "mutant_suite" not in receipt:
        continue
    with tempfile.TemporaryDirectory() as tmp:
        tree = Path(tmp) / "tree"
        shutil.copytree(arm / "planted/tree", tree)
        anchor = "dst.Infinity = false"
        source, = [p for p in tree.glob("*.go") if "originalBoundary" in p.read_text()]
        text = source.read_text()
        assert text.count(anchor) == 1
        source.write_text(text.replace(anchor, 'println("BOUNDARY_FLAG", dst.Infinity); ' + anchor))
        run = subprocess.run(["go", "test", "-count=1", "-v", "./..."], cwd=tree,
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
        assert run.returncode == receipt["mutant_suite"]
        lines = run.stdout.splitlines()
        print(arm.parts[-3], arm.name, lines.count(b"BOUNDARY_FLAG false"),
              lines.count(b"BOUNDARY_FLAG true"), sep=",")
