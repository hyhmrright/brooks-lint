"""Replay the pinned patch-ng CLI, frozen checker and installed skill offline."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = "be2dda5aac7a709041ec80481c604be576d2673c"
HOLDOUT = HERE.parent / "001-independent/holdout"
sys.path.insert(0, str(HOLDOUT.parent))
from checker_replay import baseline, check, invoke, require

SOURCE = HOLDOUT / "samples/patch-ng/patch_ng.py"
CONTRACT = HERE / "contract.json"
LEGACY = HERE.parent / "logic-lens-001/contract.json"
SCENARIOS = ("success", "first-mismatch", "last-mismatch")
TARGETS = ["first.txt", "last.txt"]


def observe(work):
    native = runpy.run_path(str(HOLDOUT / "replay.py"))["observe"]
    measured = []
    for scenario in SCENARIOS:
        folder = work / scenario
        row = native("patch-ng", SOURCE, scenario, folder)
        require(not list(folder.glob("*.orig")), "Unexpected surviving backup")
        measured.append(row)
    historical = json.loads((HOLDOUT / "results.json").read_bytes())["holdout"]["patch-ng"]
    require(measured == historical["observations"], "Real CLI differs from the original holdout")
    return measured


def audit(work, program):
    # State the observable obligation independently of the checker's witness predicate.
    claim = """(bad good : String) : Prop :=
      let d := PatchNg.initial bad
      let r := PatchNg.run d
      r.failures = [bad] ∧ PatchNg.exitCode r = 255 ∧
      r.mutations = [("os.rename", good), ("open", good)] ∧
      d good = "old\\n" ∧ r.disk good = "new\\n" ∧
      d bad = "unmatched\\n" ∧ r.disk bad = "unmatched\\n" ∧ r.disk good ≠ d good
"""
    statements = [("auditFirst", "first.txt", "last.txt"), ("auditLast", "last.txt", "first.txt")]
    probe = program + "\nprivate def diskClaim " + claim
    for index, (name, bad, good) in enumerate(statements, 1):
        probe += f'theorem {name} : diskClaim "{bad}" "{good}" := reviewedContract.{index}\n#print axioms {name}\n'
    probe += ('theorem auditContract : PatchNg.witness "first.txt" "last.txt" ∧ '
              'PatchNg.witness "last.txt" "first.txt" := reviewedContract\n#print axioms auditContract\n')
    path = work / "Audit.lean"
    path.write_text(probe)
    result = invoke(["lean", path], work)
    expected = [f"'{name}' does not depend on any axioms" for name in ("auditFirst", "auditLast", "auditContract")]
    require(result.stdout.strip().splitlines() == expected and not result.stderr, result)
    return expected


def replay(work, record):
    require(sys.version_info[:2] == (3, 11) and os.name == "posix", "Use POSIX Python 3.11")
    require("version 4.19.0," in invoke(["lean", "--version"], work).stdout, "Use Lean 4.19.0")
    old = baseline(work, ROOT, PIN)
    size_refusal = check(old, SOURCE, LEGACY, work, "unverified")
    require(size_refusal["reason"] == "File exceeds the 32 KiB review limit", size_refusal)
    old_contract_result = check(old, SOURCE, CONTRACT, work, "unverified")
    install = work / "installed"
    invoke(["node", ROOT / "bin/brooks-lint.mjs", "install", "--dir", install], work)
    checker = install / "brooks-verify/scripts/verify_batch.py"
    default_refusal = check(checker, SOURCE, LEGACY, work, "unverified")
    require(default_refusal == size_refusal, "General source limit drift")
    report = check(checker, SOURCE, CONTRACT, work, "counterexample")
    data = SOURCE.read_bytes()
    require(report["source_sha256"] == hashlib.sha256(data).hexdigest() and
            report["contract"] == json.loads(CONTRACT.read_bytes()) and report["targets"] == TARGETS
            and report["model"] == "patch-ng-1.18.1", "Source, contract or model drift")

    observations = observe(work)
    witnesses = []
    for row, bad, good in zip(observations[1:], TARGETS, reversed(TARGETS)):
        require(row["changed"] == [good], row)
        witnesses.append(dict(scenario=row["scenario"], failed_target=bad, exit=row["exit"],
                              mutations=row["mutations"], before=decode(row["before_hex"]),
                              after=decode(row["after_hex"])))
    require(witnesses == report["witnesses"], "Checker witnesses do not match disk observations")
    program = report["lean_certificate"]
    axioms = audit(work, program)
    cert = HERE / "counterexamples.lean"
    if record:
        cert.write_bytes(program.encode())
    require(program.encode() == cert.read_bytes(), "Certificate differs")

    # Preserve length when altering failure handling, then append a byte to the genuine source.
    old_code = b"return (errors == 0)"
    require(data.count(old_code) == 1, "Source mutation site drift")
    controls = {"default-limit": default_refusal}
    for name, content in [("changed-return", data.replace(old_code, b"return (errors != 0)")),
                          ("extra-byte", data + b"\n")]:
        path = work / (name + ".py")
        path.write_bytes(content)
        controls[name] = check(checker, path, CONTRACT, work, "unverified")
    return dict(frozen_commit=PIN, frozen_previous_contract=size_refusal, frozen_new_contract=old_contract_result,
                source_sha256=report["source_sha256"], source_bytes=len(data), status=report["status"],
                model=report["model"], certificate=cert.name, certificate_sha256=hashlib.sha256(cert.read_bytes()).hexdigest(),
                lean="4.19.0", axiom_checks=axioms, native=observations, witnesses=witnesses, controls=controls)


def audit_repair(work, program):
    probe = program + """
theorem auditMismatch (disk : BatchUpdate.Disk) (batch : List PatchNgStaged.Target)
    (bad : PatchNgStaged.Target) (member : bad ∈ batch)
    (mismatch : bad.matches (disk bad.path) = false) :
    let result := PatchNgStaged.run disk batch
    result.exitCode = 255 ∧ result.mutations = [] ∧ result.disk = disk :=
  reviewedContract disk batch bad member mismatch
#print axioms auditMismatch
"""
    path = work / "RepairAudit.lean"
    path.write_text(probe)
    result = invoke(["lean", path], work)
    lines = result.stdout.strip().splitlines()
    require(lines == ["'auditMismatch' does not depend on any axioms"] and not result.stderr, result)
    return lines


def middle_mismatch(fixed, folder, middle):
    """Challenge strict source matching with a three-file batch and a context line."""
    folder.mkdir()
    paths = ["first.txt", "middle.txt", "last.txt"]
    expected = b"context\nold\n"
    before = dict(zip(paths, [expected, middle, expected]))
    for name, data in before.items():
        (folder / name).write_bytes(data)
    (folder / "input.diff").write_text("".join(
        f"--- {name}\n+++ {name}\n@@ -1,2 +1,2 @@\n context\n-old\n+new\n" for name in paths))
    run = invoke([sys.executable, "-I", "-B", HOLDOUT / "native.py", fixed, json.dumps(paths),
                  "--debug", "input.diff"], folder, check=False)
    trace = json.loads((folder / "trace.json").read_bytes())
    after = {name: (folder / name).read_bytes() for name in paths}
    require(run.returncode == 255 and "source file is different - b'middle.txt'" in run.stderr and
            trace == [] and after == before and not list(folder.glob("*.orig")), (run, trace, after))
    return dict(exit=run.returncode, mutations=trace, before_hex={p: b.hex() for p, b in before.items()},
                after_hex={p: b.hex() for p, b in after.items()})


def replay_repair(work, original):
    fixed = work / "patch_ng.py"
    shutil.copyfile(SOURCE, fixed)
    invoke(["git", "apply", "--no-index", HERE / "staged.patch"], work)
    revision = "50625c50ea266a60a71645491895fc49ceb2c84a"
    previous = work / "previous"
    previous.mkdir()
    frozen = check(baseline(previous, ROOT, revision), fixed, CONTRACT, work, "unverified")
    checker = work / "installed/brooks-verify/scripts/verify_batch.py"
    report = check(checker, fixed, CONTRACT, work, "verified")
    digest = hashlib.sha256(fixed.read_bytes()).hexdigest()
    require(report["source_sha256"] == digest and report["contract"] == json.loads(CONTRACT.read_bytes()) and
            report["model"] == "patch-ng-staged-1.18.1", report)

    native = runpy.run_path(str(HOLDOUT / "replay.py"))["observe"]
    observations = []
    for initial in original["native"]:
        scenario = initial["scenario"]
        folder = work / ("fixed-" + scenario)
        row = native("patch-ng", fixed, scenario, folder)
        require(row["before_hex"] == initial["before_hex"] and not list(folder.glob("*.orig")), row)
        if scenario == "success":
            require(row == initial, row)
        else:
            require(row["exit"] == 255 and row["outcome"] == "mismatch-rejected" and
                    row["mutations"] == [] and row["changed"] == [] and row["after_hex"] == row["before_hex"], row)
        observations.append(row)

    # Re-enable commit after a validation error. The same native probe must now
    # see a partial update, and the installed verifier must refuse the mutation.
    control = work / "unguarded.py"
    guard = b"\n    if errors == 0:\n"
    repaired_bytes = fixed.read_bytes()
    require(repaired_bytes.count(guard) == 1, "Commit guard drift")
    control.write_bytes(repaired_bytes.replace(guard, guard.replace(b"errors == 0", b"True")))
    refusal = check(checker, control, CONTRACT, work, "unverified")
    reverted = native("patch-ng", control, "last-mismatch", work / "unguarded")
    require(reverted == original["native"][-1], reverted)
    middle = {name: middle_mismatch(fixed, work / name, contents) for name, contents in
              (("wrong-context", b"different\nold\n"), ("already-updated", b"context\nnew\n"))}
    program = report["lean_certificate"]
    cert = HERE / "staged.lean"
    require(cert.read_bytes() == program.encode(), "Repair certificate differs")
    axioms = audit_repair(work, program)
    return dict(frozen_commit=revision, frozen=frozen, status=report["status"], model=report["model"],
                source_sha256=digest, source_bytes=fixed.stat().st_size, certificate=cert.name,
                certificate_sha256=hashlib.sha256(cert.read_bytes()).hexdigest(),
                lean="4.19.0", axiom_checks=axioms, native=observations, middle_mismatch=middle,
                unguarded_control=dict(checker=refusal, observation=reverted))


def decode(snapshot):
    return {name: bytes.fromhex(contents).decode("ascii") for name, contents in snapshot.items()}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--record", action="store_true", help="regenerate the checked evidence")
    args = cli.parse_args()
    for key in ("LEAN_PATH", "LEAN_SRC_PATH"):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        result = replay(Path(tmp), args.record)
        repaired = replay_repair(Path(tmp), result)
    dest = HERE / "results.json"
    if args.record:
        dest.write_text(json.dumps(result, indent=2) + "\n")
    require(result == json.loads(dest.read_bytes()), "Evidence drift")
    dest = HERE / "staged-results.json"
    if args.record:
        dest.write_text(json.dumps(repaired, indent=2) + "\n")
    require(repaired == json.loads(dest.read_bytes()), "Repair evidence drift")
    for label, report in (("original", result), ("staged", repaired)):
        for row in report["native"]:
            print(label, row["scenario"], "exit", row["exit"], "target mutations", row["mutations"])
