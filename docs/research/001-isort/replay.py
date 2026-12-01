"""Rebuild the repair, recheck both certificates and compare eight isolated CLI observations."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import zipfile
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BLIND = HERE.parent / '001-blind-four'
SPEC = HERE / 'contract.json'
PIN = '7fbf30ccceb6cf6772ba2f7d6a14e242be2f1725'
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require

builder = runpy.run_path(str(HERE / 'build.py'))
blind = runpy.run_path(str(BLIND / 'replay.py'))
PATHS, _, _ = blind['fixture']('isort', None)


def frozen(name):
    return json.loads(subprocess.check_output(['git', 'show', f'{PIN}:docs/research/001-blind-four/{name}'], cwd=ROOT))


def evidence(name, data, record):
    target = HERE / name
    if record:
        target.write_bytes(data)
    require(target.read_bytes() == data, f'Evidence drift in {name}')


def audit(work, program, fixed, rows):
    lines = [program, 'set_option maxRecDepth 8192']
    names = []
    if fixed:
        lines.append('''theorem auditContract (d : Isort.Disk) (ps : List String)
            (missing : ∃ p ∈ ps, d p = none) :
            let r := Isort.repaired d ps
            r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
          reviewedContract d ps missing''')
    else:
        lines.append(r'''theorem auditContract :
            let ps := ["first.py", "middle.py", "last.py"]
            let d := Isort.initial
            let r := Isort.original d ps
            r.failure = some "first.py" ∧ r.exitCode = 0 ∧ r.writes = ["middle.py", "last.py"] ∧
            ps.map r.disk = [none, some "import os\nimport sys\n", some "import os\nimport sys\n"] ∧
            r.disk "middle.py" ≠ d "middle.py" := reviewedContract''')
    for i, row in enumerate(rows):
        def string(h):
            return 'none' if h is None else '(some ' + json.dumps(bytes.fromhex(h).decode('ascii')) + ')'
        before = ''.join(f'if p = {json.dumps(p)} then {string(h)} else '
                         for p, h in row['before_hex'].items()) + 'none'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        require(all(kind == 'os.rename' for kind, _ in row['mutations']), row)
        writes = json.dumps([p for _, p in row['mutations']])
        facts = [f'r.failure = {failed}', f'r.exitCode = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {string(h)}' for p, h in row['after_hex'].items())
        name = f'auditRun{i}'
        names.append(name)
        schedule = 'repaired' if fixed else 'original'
        lines.append(f'theorem {name} : let d : Isort.Disk := fun p => {before}\n'
                     f'    let r := Isort.{schedule} d {json.dumps(PATHS)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
    lines.append('#print axioms auditContract')
    lines.extend('#print axioms ' + name for name in names)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    require(run.returncode == 0 and not run.stderr and
            run.stdout.splitlines()[0] == ("'auditContract' depends on axioms: [propext]" if fixed
                                           else "'auditContract' does not depend on any axioms") and
            all(f"'{name}' does not depend on any axioms" in run.stdout.splitlines() for name in names),
            run.stdout + run.stderr)
    return names


def replay(work, record):
    require(sys.version_info[:2] == (3, 11), 'Use CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    original = builder['ORIGINAL']
    lock = frozen('lock.json')
    require(json.loads((BLIND / 'lock.json').read_bytes()) == lock, 'Frozen dependency lock drift')
    site = work / 'site'
    require(hashlib.sha256(original.read_bytes()).hexdigest() == lock[original.name], 'Upstream wheel drift')
    repair = work / original.name
    builder['build'](repair)
    old = baseline(work, ROOT, PIN)
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    history = {r['bad_target']: r for r in frozen('results.json')['samples']['isort']['runs']}
    results = {}
    for label, source in [('original', original), ('repair', repair)]:
        fixed = label == 'repair'
        refusal = check(old, source, SPEC, work, 'unverified')
        previous_policy = check(old, source, HERE.parent / '001-pyupgrade/contract.json', work, 'unverified')
        report = check(checker, source, SPEC, work, 'verified' if fixed else 'counterexample')
        require(Path(report.pop('source')) == source and report['contract'] == json.loads(SPEC.read_bytes()) and
                report['source_sha256'] == hashlib.sha256(source.read_bytes()).hexdigest(), report)
        with zipfile.ZipFile(source) as archive:
            archive.extractall(site)
        rows = [blind['observe'](site, work / f'{label}-{i}', 'isort', i) for i in (0, 1, 2, None)]
        for row in rows:
            prev = history[row['bad_target']]
            if not fixed or row['bad_target'] is None:
                require(row == prev, row)
            else:
                require(row['before_hex'] == prev['before_hex'] and row['exit_code'] == 1 and
                        row['before_hex'] == row['after_hex'] and row['mutations'] == row['changed'] == [], row)
        if not fixed:
            first = rows[0]
            require(report['witnesses'] == [dict(failed_target=first['bad_target'], exit=first['exit_code'],
                                                 writes=[p for _, p in first['mutations']])], report)
        require(report['archive_sha256'] == {source.name: report['source_sha256']}, report)
        program = report.pop('lean_certificate')
        names = audit(work, program, fixed, rows)
        cert = label + '.lean'
        evidence(cert, program.encode(), record)
        results[label] = dict(frozen=refusal, frozen_blind_policy=previous_policy, checker=report, certificate=cert,
                              certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                              axiom_free_native_audits=names, native=rows)
    result = dict(frozen_commit=PIN, samples=results)
    evidence('results.json', (json.dumps(result, indent=2, sort_keys=True) + '\n').encode(), record)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print('Isort original counterexample and preflight repair verified against eight real CLI runs.')
