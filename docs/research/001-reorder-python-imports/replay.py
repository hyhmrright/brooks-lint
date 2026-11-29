"""Rebuild the repair and compare source-bound Lean conclusions against real reorder-python-imports runs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-next'
ROOT = HERE.parents[2]
PIN = '9b5c9603ca54842eeb771966d885bb0bd368dd46'
SPEC = HERE / 'contract.json'
TOOL = 'reorder-python-imports'
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require

builder = runpy.run_path(str(HERE / 'build.py'))
blind = runpy.run_path(str(BLIND / 'replay.py'))


PATHS, _, _, _ = blind['fixture'](TOOL, None)


def frozen_json(filename):
    return json.loads(subprocess.check_output(['git', 'show', PIN + ':docs/research/001-blind-next/' + filename],
                                             cwd=ROOT))


def lean_value(raw):
    return 'none' if raw is None else '(some ' + json.dumps(bytes.fromhex(raw).decode()) + ')'


def audit(work, program, fixed, rows):
    schedule = 'repaired' if fixed else 'original'
    lines = [program, 'set_option maxRecDepth 8192']
    if fixed:
        lines.append("""
theorem auditContract (d : ReorderImports.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := ReorderImports.repaired d ps
    r.failure.isSome = true ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedReorderContract d ps missing
""")
    else:
        for index, row in enumerate(rows[1:3], 1):
            bad = json.dumps(row['bad_target'])
            writes = json.dumps([path for _, path in row['mutations']])
            initial = ', '.join(lean_value(row['before_hex'][p]) for p in PATHS)
            final = ', '.join(lean_value(row['after_hex'][p]) for p in PATHS)
            lines.append(f"""
theorem auditWitness{index} :
    let paths : List String := {json.dumps(PATHS)}
    let d := ReorderImports.initial {bad}
    let r := ReorderImports.original d paths
    paths.map d = [{initial}] ∧ r.failure = some {bad} ∧ PyUpgrade.exitCode r = 1 ∧
    r.writes = {writes} ∧ paths.map r.disk = [{final}] ∧ r.disk "first.py" ≠ d "first.py" ∧
    r.disk {bad} = none := by exact ⟨rfl, reviewedCounterexamples.{index}⟩""")
    names = ['auditContract'] if fixed else ['auditWitness1', 'auditWitness2']
    # Convert the observed initial disk and the full output of each CLI run to Lean propositions.
    for i, row in enumerate(rows):
        require(set(row['before_hex']) == set(row['after_hex']) == set(PATHS), 'Incomplete disk snapshot')
        require(all(event == 'open' for event, _ in row['mutations']), row)
        before = ''.join(f'if p = {json.dumps(p)} then {lean_value(value)} else '
                         for p, value in row['before_hex'].items()) + 'none'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        writes = json.dumps([p for _, p in row['mutations']])
        facts = [f'r.failure = {failed}', f'PyUpgrade.exitCode r = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {lean_value(value)}' for p, value in row['after_hex'].items())
        name = 'auditRun' + str(i)
        lines.append(f'theorem {name} : let d : ReorderImports.Disk := fun p => {before}\n'
                     f'    let r := ReorderImports.{schedule} d {json.dumps(PATHS)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
        names.append(name)
    lines.extend('#print axioms ' + name for name in names)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    require(run.returncode == 0 and not run.stderr and run.stdout.strip().splitlines() ==
            [f"'{name}' does not depend on any axioms" for name in names], run.stdout + run.stderr)
    return names


def evidence(name, data, record):
    file = HERE / name
    if record:
        file.write_bytes(data)
    require(file.read_bytes() == data, f'Evidence drift: {name}')


def observations(work, site, prefix):
    original = prefix == 'original'
    folder = work / prefix
    folder.mkdir()
    rows = [blind['observe'](folder, site, TOOL, i) for i in (0, 1, 2, None)]
    history = {row['bad_target']: row for row in frozen_json('results.json')['samples'][TOOL]['runs']}
    for row in rows:
        prev = history[row['bad_target']]
        if original or row['bad_target'] is None:
            require(row == prev, row)
        else:
            require(row['before_hex'] == prev['before_hex'] and row['exit_code'] == 1 and
                    row['after_hex'] == row['before_hex'] and row['mutations'] == row['changed'] == [], row)
    return rows


def replay(work, record):
    require(sys.version_info[:2] == (3, 11) and os.name == 'posix', 'Use POSIX CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    site = work / 'site'
    blind['check_seal']()
    original = builder['ORIGINAL']
    dep, = original.parent.glob('classify_imports-*.whl')
    lock = frozen_json('lock.json')
    for wheel in (original, dep):
        require(hashlib.sha256(wheel.read_bytes()).hexdigest() == lock[wheel.name], wheel.name)
        with zipfile.ZipFile(wheel) as archive:
            archive.extractall(site)
    repair = work / original.name
    builder['build'](repair)
    shutil.copyfile(dep, work / dep.name)
    old = baseline(work, ROOT, PIN)
    previous = check(old, original, HERE.parent / '001-pyupgrade/contract.json', work, 'unverified')
    require(previous == frozen_json('predictions.json')['samples'][TOOL]['release']['report'],
            'Sealed release prediction drift')
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    results = {}
    for label, wheel in [('original', original), ('repair', repair)]:
        fixed = label == 'repair'
        refusal = check(old, wheel, SPEC, work, 'unverified')
        report = check(checker, wheel, SPEC, work, 'verified' if fixed else 'counterexample')
        digest = hashlib.sha256(wheel.read_bytes()).hexdigest()
        require(Path(report.pop('source')) == wheel and report['contract'] == json.loads(SPEC.read_bytes()) and
                report['source_sha256'] == digest and report['archive_sha256'] ==
                {wheel.name: digest, dep.name: hashlib.sha256(dep.read_bytes()).hexdigest()}, 'Artifact binding drift')
        if fixed:
            with zipfile.ZipFile(repair) as archive:
                archive.extractall(site)
        rows = observations(work, site, label)
        if not fixed:
            witnesses = [dict(failed_target=r['bad_target'], exit=r['exit_code'], writes=[p for _, p in r['mutations']])
                         for r in rows[1:3]]
            require(report['witnesses'] == witnesses, 'Checker witness differs from native trace')
        program = report.pop('lean_certificate')
        audits = audit(work, program, fixed, rows)
        cert = label + '.lean'
        evidence(cert, program.encode(), record)
        results[label] = dict(frozen=refusal, checker=report, certificate=cert,
                              certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                              axiom_free_audits=audits, native=rows)
    result = dict(frozen_commit=PIN, frozen_blind_policy=previous, lean='4.19.0', samples=results)
    evidence('results.json', (json.dumps(result, indent=2) + '\n').encode(), record)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print('Original middle/last witnesses and preflight rejection verified; 8 real CLI runs matched.')
