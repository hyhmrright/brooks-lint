"""Explicit offline replay. Run only inside an isolated sandbox with reviewed inputs."""
import json
import subprocess
import sys
from pathlib import Path

from build import CASES, ROOT


def replay(directory, case, key):
    source = "import sys\nsys.path.insert(0, '.')\n" + case["probe"]
    for args in ["", *key["control_and_secondary_args"]]:
        source += (
            f"\ntry: print(repr(probe({args})))\n"
            "except Exception as e: print(type(e).__name__, str(e))\n"
        )
    if case["excerpt"] and key["decision"] != "unknown":
        source += (
            f"try: exec({case['excerpt']!r})\n"
            "except Exception as e: print(type(e).__name__)\n"
            "else: print('pass')\n"
        )
    return subprocess.check_output(
        [sys.executable, "-ISB", "-c", source], cwd=directory, text=True, timeout=10
    ).splitlines()


if __name__ == "__main__":
    if sys.version_info[:2] != (3, 11):
        sys.exit("Use Python 3.11")
    keys = json.loads((ROOT / "oracle.json").read_text())
    for case, key in zip(CASES, keys, strict=True):
        for side in ("base", "current"):
            directory = Path(sys.argv[1]) / case["id"] / side
            results = replay(directory, case, key)
            if results != key[side]:
                sys.exit(f"{directory} mismatch: {results!r}")
            print(case["id"], side, results)
