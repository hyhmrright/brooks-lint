"""Post hoc UUID input trace. Does not change the scored replays."""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile

print("round,arm,full_eof,full_other_error")
for arm in sorted(Path(sys.argv[1]).glob("round*/uuid/*")):
    with tempfile.TemporaryDirectory() as tmp:
        tree = Path(tmp) / "tree"
        shutil.copytree(arm / "planted/tree", tree)
        file, = [p for p in tree.glob("*.go") if "type terminalReader struct" in p.read_text()]
        text = file.read_text()
        anchor = "if n == len(p) && err == io.EOF {"
        assert text.count(anchor) == 1
        file.write_text(text.replace(anchor, '''if n == len(p) && err != nil {
            if err == io.EOF { println("OBSERVE_FULL_EOF") } else { println("OBSERVE_FULL_OTHER") }
        }
        ''' + anchor))
        run = subprocess.run(["go", "test", "-count=1", "-v", "./..."], cwd=tree,
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
        assert run.returncode == json.loads((arm / "result.json").read_text())["mutant_suite"]
        lines = run.stdout.splitlines()
        print(arm.parts[-3], arm.name, lines.count(b"OBSERVE_FULL_EOF"),
              lines.count(b"OBSERVE_FULL_OTHER"), sep=",")
