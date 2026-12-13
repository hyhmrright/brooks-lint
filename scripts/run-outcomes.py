"""Run only the pinned Python entries in a disposable environment with python3 -I."""
import ast
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from typing import cast

ROOT = Path(__file__).resolve().parents[1]
PLANNER = ROOT / "skills/brooks-test/scripts/python-outcomes.py"


def check(data, pin):
    if hashlib.sha256(data).hexdigest() != pin:
        raise ValueError("Snapshot mismatch")
    return data


def load(name, pin, prefix="outcome"):
    return json.loads(check((ROOT / f"evals/codex/{prefix}-{name}.json").read_bytes(), pin))


def observe(data, entry, cases):
    tree = ast.parse(data.decode())
    function, = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == entry]
    nodes = [function]
    if entry == "canonicalize_name":
        nodes.extend(n for n in tree.body if isinstance(n, ast.Assign)
                     and isinstance(n.targets[0], ast.Name) and n.targets[0].id == "_validate_regex")
        nodes.extend(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "InvalidName")
    if entry == "duration_iso_string":
        nodes.extend(n for n in tree.body if isinstance(n, ast.FunctionDef)
                     and n.name == "_get_duration_components")
    env = dict(os=os, sys=sys, re=re, cast=cast, datetime=datetime, NormalizedName=str)
    exec(compile(ast.Module(body=nodes, type_ignores=[]), "pinned.py", "exec"), env)
    fn = env[entry]
    values = []
    for case in cases:
        if entry == "canonicalize_name":
            try:
                value = fn(case[0], validate=case[1])
            except env["InvalidName"]:
                value = "InvalidName"
        elif entry == "format_filename":
            kind, name, shorten, _ = case
            filename = {"bytes": name.encode(), "text": name, "invalid-byte": name.encode() + b"\xff",
                        "surrogate": name + "\udcff"}[kind]
            try:
                value = fn(filename, shorten)
            except UnicodeError as error:
                value = type(error).__name__
        else:
            value = fn(datetime.timedelta(microseconds=case[0]))
        values.append(value)
    return values


def run(parent, project, domain, rotate=False):
    repo = parent / Path(project["repo"]).name
    entry = project["entry"]
    source, _ = [check(subprocess.check_output(["git", "show", project["commit"] + ":" + path],
                                               cwd=repo), pin) for path, pin in project["files"].items()]
    args = [sys.executable, "-I", PLANNER, entry]
    if rotate:
        args.append("--rotate")
    plan = json.loads(subprocess.check_output(args, input=source))
    if plan["rows"] != project["rows"]:
        raise ValueError("Planner drift")
    cases = domain["cases"]
    baseline = observe(source, entry, cases)
    if baseline != [case[-1] for case in cases]:
        raise ValueError("Oracle mismatch")
    results = []
    for row in plan["rows"]:
        for family, edit in row["edits"].items():
            changed = source[:row["start"]] + edit["replacement"].encode() + source[row["end"]:]
            check(changed, edit["mutation"])
            results.append(dict(family=family, mutation=edit["mutation"], outputs=observe(changed, entry, cases)))
    return dict(source=plan["source"], baseline=baseline, results=results)


if __name__ == "__main__":
    if os.name != "posix" or sys.getfilesystemencoding() != "utf-8":
        raise RuntimeError("Requires POSIX and UTF-8")
    rotate = sys.argv[2:] == ["--rotate"]
    if rotate:
        projects = load("plans", "ef686706a16841637eb4112fa485140eed72ddd667bb0134b69cdfdedd1a9ea7", "rotation")
        domains = load("domains", "a15842ab12a09c428802956e7fc8220d9fb1904e69730aac0f221f3276b8b470", "rotation")
    else:
        projects = load("projects", "c856bbbbdf11c6f1338d8b0813ed241a4653606874cfc37b8f9fe315b2ad7910")
        domains = load("domains", "c40d4439565d22db2cb523b0c5dc5b96ef2d62fd23d7d1874b1512b579bb9bc1")
    print(json.dumps([run(Path(sys.argv[1]), p, d, rotate) for p, d in zip(projects, domains, strict=True)], indent=2))
