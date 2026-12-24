"""Run only inside a disposable offline sandbox after inspecting upstream code."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent


def load(name):
    return json.loads((HERE / name).read_text())


def observe(path, key, excerpt):
    code = "import sys\nsys.path.insert(0, '.')\n" + key["setup"] + "\n"
    for expr in (key["expression"], key["control"]):
        if expr:
            code += (f"try: print(repr({expr}))\n"
                     "except Exception as e: print(type(e).__name__, str(e))\n")
    if excerpt:
        code += (f"try: exec({excerpt!r})\n"
                 "except Exception as e: print(type(e).__name__, str(e))\n"
                 "else: print('pass')\n")
    return subprocess.check_output(
        [sys.executable, "-ISB", "-c", code], cwd=path, timeout=8, text=True
    ).strip().splitlines()


def main(root):
    if sys.version_info[:2] != (3, 11):
        sys.exit("Use CPython 3.11")
    inputs = load("registration.json")["inputs"]
    expected = load("observations.json")
    for case, key in zip(load("cases.json"), load("oracle.json"), strict=True):
        name = case["id"]
        path = root / name
        files = {str(f.relative_to(path)): f.read_text()
                 for f in path.rglob("*") if f.is_file() and f.suffix != ".pyc"}
        digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
        if digest != inputs[name]:
            sys.exit(f"{name} input mismatch")
        for side in ("base", "current"):
            result = observe(path / side, key, case["excerpt"])
            if result != expected[name][side]:
                sys.exit(f"{name} {side} mismatch {result!r}")
            print(name, side, result)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
