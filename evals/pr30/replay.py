"""Maintainer only. Executes pinned third-party code. Use an isolated offline host."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import textwrap

from build import CASES, ROOT, export, snapshot


def run(directory, code, js):
    command = ["node", "-e"] if js else [sys.executable, "-ISB", "-c"]
    return subprocess.check_output(
        [*command, code], cwd=directory, timeout=10,
        env={"PATH": os.environ["PATH"], "LC_ALL": "C"}, text=True,
    ).strip()


def witness(case, key, directory):
    module = case["files"][-1]
    probe, control = key["probe"], key["control"]
    if module.endswith(".js"):
        code = f"""
            const m = require('./{module}')
            let r
            try {{ r = {probe} }} catch (error) {{ r = error.name }}
            console.log(JSON.stringify([r, {control}]))
        """
        return run(directory, code, True)
    package = "humanize" if module.startswith("src/") else "more_itertools"
    code = f"""import sys, datetime as dt, json
sys.path[:0] = [".", "src"]
import {package} as m
try:
{textwrap.indent(probe, '    ')}
except Exception as error:
    r = type(error).__name__
print(json.dumps([r, {control}]))
"""
    return run(directory, code, False)


def assertion(case, directory, excerpt):
    # Parameter rows use the equality semantics specified in the packet.
    # Missing imports or harness failures must never count as detection.
    ident = case["id"]
    module = case["files"][-1]
    if module.endswith(".js"):
        expr = {
            "increment": "m(v[0],v[1],v[3],v[4],v[5]) === v[2]",
            "identifier": "m(v[0],v[1],v[3],v[4],v[5]) === v[2]",
            "metadata": "new m(v[0],v[2]).range === v[1]",
            "diff": "m(v[0],v[1]) === v[2]",
        }[case["family"]]
        code = f"""const m = require('./{module}')
const rows = [{excerpt}]
if (!rows.length) throw Error('empty rows')
console.log(rows.every(v => {expr}) ? 'pass' : 'fail')
"""
        return run(directory, code, True)

    if module.startswith("more_itertools/"):
        method = excerpt.split("def ")[1].split("(")[0]
        body = f"import more_itertools as mi\nclass Check(unittest.TestCase):\n{excerpt}\nCheck().{method}()"
    elif ident == "P28":
        # Drop only the pytest decorator. The old implementation overflows.
        body = ("import humanize\n" + excerpt.split("\n", 1)[1]
                + "\nfor sign in [1, -1]: test_intcomma_large_integer(sign)")
    else:
        call = {"P26": "naturaldelta(x)", "P27": "metric(*x)", "P29": "fractional(x)"}[ident]
        body = f"import humanize\nfor x,y in [\n{excerpt}]: assert humanize.{call} == y"
    failure = "OverflowError" if ident == "P28" and directory.name == "base" else "AssertionError"
    code = f"""import sys, unittest, datetime as dt
sys.path[:0] = [".", "src"]
try:
{textwrap.indent(body, '    ')}
except {failure}:
    print("fail")
else:
    print("pass")
"""
    return run(directory, code, False)


def replay(case, key, cache, work):
    export(case, cache, work)
    if case["hideBase"]:
        # The private counterfactual must never enter a candidate packet.
        full = snapshot(dict(case, hideBase=False), cache)
        for path, data in full.items():
            if path.startswith("base/"):
                target = work / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
    for side, expected in [("base", "before"), ("current", "after")]:
        observed = json.loads(witness(case, key, work / side))
        if json.dumps(observed) != json.dumps(key[expected]):
            raise ValueError((case["id"], side, observed, key[expected]))
        if "test" in case and key["decision"] != "unknown":
            outcome = assertion(case, work / side, (work / "excerpt.txt").read_text())
            want = "fail" if side == "base" and key["decision"] == "caught" else "pass"
            if outcome != want:
                raise ValueError((case["id"], side, outcome, want))
    print(case["id"], "verified")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--execute-upstream", required=True, action="store_true")
    args = parser.parse_args()
    keys = {row["id"]: row for row in json.loads((ROOT / "oracle.json").read_text())}
    with tempfile.TemporaryDirectory() as tmp:
        for case in CASES:
            replay(case, keys[case["id"]], args.cache, Path(tmp) / case["id"])
