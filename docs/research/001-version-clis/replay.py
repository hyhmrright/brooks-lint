"""Compare the frozen checker, installed certificates and the two released CLIs offline."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-cli'
ROOT = HERE.parents[2]
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require

blind = runpy.run_path(str(BLIND / 'replay.py'))
PIN = 'ca4bf4225806959f398a4196a62c9e9daadf3aac'
SPEC = HERE / 'contract.json'
TARGETS = ['first.txt', 'middle.txt', 'last.txt']
WHEELS = {'tbump': 'tbump-6.11.0-py3-none-any.whl', 'bumpver': 'bumpver-2024.1130-py2.py3-none-any.whl'}


def git_bytes(path):
    return subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT)


def disk(data):
    branches = [f'if p = {json.dumps(path)} then {json.dumps(bytes.fromhex(raw).decode())} else '
                for path, raw in data.items()]
    return '(fun p => ' + ''.join(branches) + '""' + ')'


def measured_claim(tool, row):
    # Translate independent CPython observations into closed propositions about the Lean model.
    before, after = row['before_hex'], row['after_hex']
    require(set(before) == set(after) == set(TARGETS + [tool + '.toml']), 'Unobserved file')
    require(all(event == 'open' for event, _ in row['mutations']), row['mutations'])
    code = row['exit_code']
    writes = json.dumps([path for _, path in row['mutations']])
    bad = row['missing']
    failure = ('some ' + json.dumps(bad)) if bad else 'none'
    facts = [f'r.failure = {failure}', f'VersionCLIs.exitCode r = {code}', f'r.writes = {writes}']
    facts.extend(f'r.disk {json.dumps(p)} = {json.dumps(bytes.fromhex(raw).decode())}' for p, raw in after.items())
    return f'let r := VersionCLIs.{tool} {disk(before)} {json.dumps(TARGETS)}\n    ' + ' ∧ '.join(facts)


TBUMP_CLAIM = """
theorem auditRejection (d : BatchUpdate.Disk) (paths : List String)
    (bad : ∃ p ∈ paths, VersionCLIs.tbumpPatch (d p) = none) :
    let r := VersionCLIs.tbump d paths
    r.failure.isSome = true ∧ VersionCLIs.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d paths bad
#print axioms auditRejection
"""


def bumpver_witnesses(lines, observations):
    names = []
    for index, row in enumerate(observations[1:3], 1):
        bad = json.dumps(row['missing'])
        writes = json.dumps([p for _, p in row['mutations']])
        before = [bytes.fromhex(row['before_hex'][p]).decode() for p in TARGETS]
        after = [bytes.fromhex(row['after_hex'][p]).decode() for p in TARGETS]
        config = json.dumps(bytes.fromhex(row['before_hex']['bumpver.toml']).decode())
        require(row['after_hex']['bumpver.toml'] == row['before_hex']['bumpver.toml'], row)
        name = 'auditWitness' + str(index)
        lines.append(f"""
theorem {name} :
    let ps : List String := {json.dumps(TARGETS)}
    let d := VersionCLIs.initial {bad}
    let r := VersionCLIs.bumpver d ps
    ps.map d = {json.dumps(before)} ∧ d "bumpver.toml" = {config} ∧
    r.failure = some {bad} ∧ VersionCLIs.exitCode r = 1 ∧ r.writes = {writes} ∧
    ps.map r.disk = {json.dumps(after)} ∧ r.disk "first.txt" ≠ d "first.txt" ∧
    r.disk "bumpver.toml" = {config} := by
  exact ⟨rfl, rfl, reviewedCounterexamples.{index}⟩
#print axioms {name}""")
        names.append(name)
    return names


def audit(work, tool, program, observations):
    lines = [program, 'set_option maxRecDepth 8192']
    names = []
    if tool == 'tbump':
        lines.append(TBUMP_CLAIM)
        names.append('auditRejection')
    else:
        names.extend(bumpver_witnesses(lines, observations))
    for i, row in enumerate(observations):
        name = 'observed' + str(i)
        lines.extend([f'theorem {name} : {measured_claim(tool, row)} := by decide', '#print axioms ' + name])
        names.append(name)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    expected = [f"'{name}' does not depend on any axioms" for name in names]
    require(run.returncode == 0 and run.stdout.strip().splitlines() == expected and not run.stderr,
            run.stdout + run.stderr)
    return names


def evidence(path, data, record):
    if record:
        path.write_bytes(data)
    require(path.read_bytes() == data, 'Evidence drift: ' + path.name)


def replay(work, record):
    require(os.name == 'posix' and sys.version_info[:2] == (3, 11), 'Use POSIX CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    lock = json.loads(git_bytes('docs/research/001-blind-cli/dist-lock.json'))
    require(lock == json.loads((BLIND / 'dist-lock.json').read_bytes()), 'Blind distribution lock drift')
    site = work / 'site'
    blind['packages'](site)
    old = baseline(work, ROOT, PIN)
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    legacy_spec = work / 'legacy.json'
    legacy_spec.write_bytes(git_bytes('docs/research/logic-lens-001/contract.json'))
    historic = json.loads(git_bytes('docs/research/001-blind-cli/results.json'))['samples']
    sealed = json.loads(git_bytes('docs/research/001-blind-cli/predictions.json'))['samples']
    results = {}
    for tool, wheel_name in WHEELS.items():
        wheel = BLIND / 'distributions' / wheel_name
        previous = check(old, site / sealed[tool]['source'], legacy_spec, work, 'unverified')
        require(previous == sealed[tool]['report'], 'Frozen source verdict changed')
        old_scoped = check(old, wheel, SPEC, work, 'unverified')
        verdict = 'verified' if tool == 'tbump' else 'counterexample'
        report = check(checker, wheel, SPEC, work, verdict)
        require(report['contract'] == json.loads(SPEC.read_bytes()), 'Obligation changed')
        require(Path(report.pop('source')) == wheel and
                report['source_sha256'] == hashlib.sha256(wheel.read_bytes()).hexdigest(), 'Artifact changed')
        observations = [blind['observe'](site, work / f'{tool}-{i}', tool, i) for i in (0, 1, 2, None)]
        original = {row['missing']: row for row in historic[tool]['runs']}
        require(all(row == original[row['missing']] for row in observations), 'Native evidence changed')
        require(report['archive_sha256'].get(wheel_name) == lock[wheel_name] and
                all(lock[name] == digest for name, digest in report['archive_sha256'].items()),
                'Runtime inputs differ from the frozen distributions')
        if tool == 'bumpver':
            witnesses = [dict(failed_target=row['missing'], exit=row['exit_code'],
                              writes=[p for _, p in row['mutations']]) for row in observations[1:3]]
            require(report['witnesses'] == witnesses, 'Reported witnesses differ from CLI')
        program = report.pop('lean_certificate')
        audits = audit(work, tool, program, observations)
        cert = HERE / (tool + '.lean')
        evidence(cert, program.encode(), record)
        results[tool] = dict(frozen_general=previous, frozen_scoped=old_scoped, checker=report,
                             certificate=cert.name, certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                             axiom_free_audits=audits, native=observations)
    data = dict(frozen_commit=PIN, lean='4.19.0', samples=results)
    evidence(HERE / 'results.json', (json.dumps(data, indent=2) + '\n').encode(), record)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true', help='refresh result records after auditing')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print('tbump: universal rejection verified; bumpver: middle and last counterexamples certified.')
    print('All eight native exit codes, ordered target writes and four-file byte snapshots match Lean.')
