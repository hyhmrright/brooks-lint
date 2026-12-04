"""Count executions of the previous UUID mutant's wrong-return block."""
from pathlib import Path
import subprocess, sys, tempfile, shutil, re
base = Path(sys.argv[1]).resolve()
print("round,arm,native,probe")
for d in sorted((base/"rerun").glob("round*/uuid/*")):
    with tempfile.TemporaryDirectory() as tmp:
        tree = Path(tmp)/"tree"
        shutil.copytree(d/"planted/tree", tree)
        src, = [p for p in tree.glob("*.go") if "type terminalReader struct" in p.read_text()]
        lines = src.read_text().splitlines()
        line = lines.index("\tif n == len(p) && err == io.EOF {") + 2
        counts = []
        for probe in (False, True):
            args = ["go", "test", "-count=1", "-covermode=count", "-coverprofile=profile"]
            if probe:
                shutil.copyfile(base/"uuid-protocol/probe.go", tree/"independent_boundary_test.go")
                args += ["-run", "^TestIndependentBoundary$"]
            run = subprocess.run(args + ["./..."], cwd=tree, capture_output=True, timeout=120)
            assert run.returncode == int(probe)
            if probe:
                assert b"BOUNDARY_UUID nil with EOF" in run.stdout
            matches = []
            for block in (tree/"profile").read_text().splitlines()[1:]:
                file, lo, hi, count = re.fullmatch(r"(.*):(\d+)\.\d+,(\d+)\.\d+ \d+ (\d+)", block).groups()
                if Path(file).name == src.name and int(lo) <= line <= int(hi):
                    matches.append(int(count))
            n, = matches
            counts.append(n)
        print(d.parts[-3], d.name, *counts, sep=",", flush=True)
