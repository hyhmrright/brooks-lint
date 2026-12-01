"""Recheck both certificates and compare their schedules with the released Python CLI."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
STUDY = HERE.parent / "001-independent"
sys.path.insert(0, str(STUDY))
from checker_replay import baseline, check, invoke, require
from released import TARGETS, released_packages

PIN = "f8316f812ad6cb051f73d8c6a514693d64333498"
CONTRACT = HERE / "contract.json"


def observe(work, source, mask, eager):
    folder = work / str(mask)
    folder.mkdir(parents=True)
    before = {p: b"missing\n" if mask & (1 << i) else b"1.0.0\n" for i, p in enumerate(TARGETS)}
    if not mask:
        before[TARGETS[0]] = "release α: 1.0.0, again 1.0.0\nend".encode()
    for path, data in before.items():
        (folder / path).write_bytes(data)
    argv = [sys.executable, "-I", "-B", STUDY / "holdout/native.py", source.with_name("__main__.py"),
            json.dumps(TARGETS), "--current-version", "1.0.0", "major", *TARGETS]
    # No user config or VCS tools. The module uses real argv parsing, I/O and exception handling.
    run = subprocess.run(argv, cwd=folder, env={"HOME": str(folder), "PATH": ""},
                         capture_output=True, text=True, timeout=30)
    events = json.loads((folder / "trace.json").read_bytes())
    after = {p: (folder / p).read_bytes() for p in TARGETS}
    missing = [p for p in TARGETS if before[p] == b"missing\n"]
    first = next(iter(missing), None)
    writes = TARGETS if not first else []
    if first and eager:
        writes = TARGETS[:TARGETS.index(first)]
    require(run.returncode == int(bool(missing)), (mask, run))
    if first:
        require(run.stderr.rstrip().endswith(f"VersionNotFoundException: Did not find '1.0.0' in file: '{first}'"),
                (mask, run.stderr))
    require(events == [["open", p] for p in writes], (mask, events))
    require(after == {p: before[p].replace(b"1.0.0", b"2.0.0") if p in writes else before[p] for p in TARGETS}, (mask, after))
    return dict(missing=missing, first_failure=first, exit_code=run.returncode, mutations=events,
                before_hex={p: d.hex() for p, d in before.items()}, after_hex={p: d.hex() for p, d in after.items()})


def evidence(path, data, record):
    if record:
        path.write_bytes(data)
    require(path.read_bytes() == data, f"Evidence drift: {path}")


def lean_string(value):
    # The fixtures contain ordinary UTF-8, quotes and LF, all shared JSON/Lean escapes.
    return json.dumps(value, ensure_ascii=False)


def audit(work, name, program, report, observations):
    targets = json.dumps(TARGETS)
    if name == "original":
        challenge = """
theorem auditContract (d : BatchUpdate.Disk) (ps : List String)
    (bad : ∃ p ∈ ps, BumpVersion.mismatch d p = true) :
    let r := BumpVersion.original d ps
    r.failure.isSome = true ∧ BumpVersion.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d ps bad"""
        schedule = "original"
    else:
        challenge = """
theorem auditContract :
    let d : BatchUpdate.Disk := fun p => if p = "third.txt" then "missing\\n" else "1.0.0\\n"
    let r := BumpVersion.perFile d ["first.txt", "second.txt", "third.txt"]
    r.failure = some "third.txt" ∧ BumpVersion.exitCode r = 1 ∧
    r.writes = ["first.txt", "second.txt"] ∧ r.disk "first.txt" = "2.0.0\\n" ∧
    r.disk "second.txt" = "2.0.0\\n" ∧ r.disk "third.txt" = "missing\\n" ∧
    r.disk "first.txt" ≠ d "first.txt" := reviewedCounterexample"""
        schedule = "perFile"
        row, = [r for r in observations if r["missing"] == ["third.txt"]]
        witness, = report["witnesses"]
        require(witness["failed_target"] == row["first_failure"] and witness["exit"] == row["exit_code"]
                and witness["writes"] == [p for _, p in row["mutations"]], witness)
        for key in ("before", "after"):
            require({p: data.encode().hex() for p, data in witness[key].items()} == row[key + "_hex"], witness)
    statements = [program, challenge, "#print axioms auditContract"]
    for i, row in enumerate(observations):
        clauses = [f"if p = {lean_string(p)} then {lean_string(bytes.fromhex(raw).decode())} else "
                   for p, raw in row["before_hex"].items()]
        disk = "".join(clauses) + '""'
        bad = "some " + lean_string(row["first_failure"]) if row["first_failure"] else "none"
        writes = json.dumps([p for _, p in row["mutations"]])
        facts = [f"r.failure = {bad}", f"BumpVersion.exitCode r = {row['exit_code']}", f"r.writes = {writes}"]
        facts.extend(f"r.disk {lean_string(p)} = {lean_string(bytes.fromhex(raw).decode())}"
                     for p, raw in row["after_hex"].items())
        statements.append(f"example : let d : BatchUpdate.Disk := fun p => {disk}\n"
                          f"          let r := BumpVersion.{schedule} d {targets}\n"
                          f"          {' ∧ '.join(facts)} := by decide")
    path = work / "Audit.lean"
    path.write_text("\n".join(statements) + "\n")
    run = invoke(["lean", path], work)
    require(run.stdout.strip() == "'auditContract' does not depend on any axioms" and not run.stderr, run)


def replay(work, record):
    require(sys.version_info[:2] == (3, 11) and os.name == "posix", "Use POSIX CPython 3.11")
    require("version 4.19.0," in invoke(["lean", "--version"], work).stdout, "Use Lean 4.19.0")
    frozen = baseline(work, ROOT, PIN)
    install = work / "installed"
    invoke(["node", ROOT / "bin/brooks-lint.mjs", "install", "--dir", install], work)
    checker = install / "brooks-verify/scripts/verify_batch.py"
    results = {}
    for package, eager in released_packages(work):
        name = "eager" if eager else "original"
        source = package / "bumpversion/cli.py"
        previous = check(frozen, source, HERE.parent / "logic-lens-001/contract.json", work, "unverified")
        previous_scoped = check(frozen, source, CONTRACT, work, "unverified")
        report = check(checker, source, CONTRACT, work, "counterexample" if eager else "verified")
        require(report["source_sha256"] == hashlib.sha256(source.read_bytes()).hexdigest() and
                report["contract"] == json.loads(CONTRACT.read_bytes()), name)
        require(Path(report.pop("source")) == source, "Checker reported a different CLI")
        observations = [observe(work / name, source, mask, eager) for mask in range(8)]
        program = report.pop("lean_certificate")
        audit(work, name, program, report, observations)
        cert = HERE / (name + ".lean")
        evidence(cert, program.encode(), record)
        results[name] = dict(frozen_previous_contract=previous, frozen_scoped_contract=previous_scoped,
                             checker=report, certificate=cert.name,
                             certificate_sha256=hashlib.sha256(program.encode()).hexdigest(), native=observations)
    # Keep the main source intact but change the helper that performs writes.
    changed = work / "helper-control/bumpversion"
    shutil.copytree(STUDY / "upstream/bumpversion", changed)
    helper = changed / "utils.py"
    helper.write_bytes(helper.read_bytes() + b"\n")
    refusal = check(checker, changed / "cli.py", CONTRACT, work, "unverified")
    data = dict(frozen_commit=PIN, lean="4.19.0", dependency_control=refusal, samples=results)
    evidence(HERE / "results.json", (json.dumps(data, indent=2) + "\n").encode(), record)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", action="store_true", help="regenerate certificates and result records")
    args = parser.parse_args()
    for key in ("LEAN_PATH", "LEAN_SRC_PATH"):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print("bump2version 1.0.1: verified original, certified eager counterexample, 16 CLI replays matched")
