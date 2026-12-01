"""Rebuild the repair, recheck both certificates and compare eight isolated CLI observations."""
import argparse
import copy
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import zipfile
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BLIND = HERE.parent / '001-blind-four'
SPEC = HERE / 'contract.json'
PIN = 'ebbb8dd2168ad587557e648112e338d7a1010b0d'
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require

builder = runpy.run_path(str(HERE / 'build.py'))
blind = runpy.run_path(str(BLIND / 'replay.py'))
PATHS, _, _ = blind['fixture']('autoflake', None)


def frozen(name):
    return json.loads(subprocess.check_output(['git', 'show', f'{PIN}:docs/research/001-blind-four/{name}'], cwd=ROOT))


def evidence(name, data, record):
    target = HERE / name
    if record:
        target.write_bytes(data)
    require(target.read_bytes() == data, f'Evidence drift in {name}')


def comparable(row):
    # Inter-file worker order may change. Keep repetitions and event kinds.
    return dict(row, mutations=sorted(row['mutations']))


def comparable_result(result):
    snapshot = copy.deepcopy(result)
    for sample in snapshot['samples'].values():
        sample['native'] = [comparable(row) for row in sample['native']]
    return snapshot


def audit(work, program, fixed, rows):
    lines = [program, 'set_option maxRecDepth 8192']
    names = []
    if fixed:
        lines.append('''theorem auditContract (d : Autoflake.Disk) (ps schedule : List String)
            (missing : ∃ p ∈ ps, d p = none) :
            let r := Autoflake.repaired d ps schedule
            r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
          reviewedContract d ps schedule missing''')
    else:
        lines.append(r'''theorem auditContract :
            let ps := ["first.py", "middle.py", "last.py"]
            let order := ["middle.py", "last.py", "first.py"]
            let d := Autoflake.initial
            let r := Autoflake.original d order
            order.Perm ps ∧ d "first.py" = none ∧ r.failure = some "first.py" ∧
            r.exitCode = 1 ∧ r.writes = ["middle.py", "last.py"] ∧
            ps.map r.disk = [none, some "\nprint(1)\n", some "\nprint(1)\n"] ∧
            r.disk "middle.py" ≠ d "middle.py" := reviewedContract''')
    for i, row in enumerate(rows):
        def string(h):
            return 'none' if h is None else '(some ' + json.dumps(bytes.fromhex(h).decode('ascii')) + ')'
        before = ''.join(f'if p = {json.dumps(p)} then {string(h)} else '
                         for p, h in row['before_hex'].items()) + 'none'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        require(all(kind == 'open' for kind, _ in row['mutations']), row)
        observed = [p for _, p in row['mutations']]
        # A missing worker has no target-write event. Choose a compatible position
        # for it; rejected preflight does not dispatch any workers.
        order = PATHS if fixed and row['bad_target'] else observed + ([row['bad_target']] if row['bad_target'] else [])
        require(sorted(order) == sorted(PATHS), row)
        writes = json.dumps(observed)
        facts = [f'r.failure = {failed}', f'r.exitCode = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {string(h)}' for p, h in row['after_hex'].items())
        name = f'auditRun{i}'
        names.append(name)
        call = f'Autoflake.repaired d {json.dumps(PATHS)}' if fixed else 'Autoflake.original d'
        facts.extend(f'({json.dumps(order)} : List String).count {json.dumps(p)} = 1' for p in PATHS)
        facts.append(f'({json.dumps(order)} : List String).length = {len(PATHS)}')
        lines.append(f'theorem {name} : let d : Autoflake.Disk := fun p => {before}\n'
                     f'    let r := {call} {json.dumps(order)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
    lines.append('#print axioms auditContract')
    lines.extend('#print axioms ' + name for name in names)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    require(run.returncode == 0 and not run.stderr and
            run.stdout.splitlines()[0] == ("'auditContract' depends on axioms: [propext, Quot.sound]" if fixed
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
    pyflakes, = original.parent.glob('pyflakes-*.whl')
    require(hashlib.sha256(pyflakes.read_bytes()).hexdigest() == lock[pyflakes.name], 'pyflakes wheel drift')
    shutil.copyfile(pyflakes, work / pyflakes.name)
    with zipfile.ZipFile(pyflakes) as archive:
        archive.extractall(site)
    repair = work / original.name
    builder['build'](repair)
    old = baseline(work, ROOT, PIN)
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    history = {r['bad_target']: r for r in frozen('results.json')['samples']['autoflake']['runs']}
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
        rows = [blind['observe'](site, work / f'{label}-{i}', 'autoflake', i) for i in (0, 1, 2, None)]
        for row in rows:
            prev = history[row['bad_target']]
            if not fixed or row['bad_target'] is None:
                require(comparable(row) == comparable(prev), row)
            else:
                require(row['before_hex'] == prev['before_hex'] and row['exit_code'] == 1 and
                        row['before_hex'] == row['after_hex'] and row['mutations'] == row['changed'] == [], row)
        if not fixed:
            first = rows[0]
            require(report['witnesses'] == [dict(failed_target=first['bad_target'], exit=first['exit_code'],
                                                 writes=PATHS[1:])], report)
            require(sorted(p for _, p in first['mutations']) == sorted(PATHS[1:]), first)
        require(report['archive_sha256'] == {source.name: report['source_sha256'], pyflakes.name: lock[pyflakes.name]}, report)
        program = report.pop('lean_certificate')
        names = audit(work, program, fixed, rows)
        cert = label + '.lean'
        evidence(cert, program.encode(), record)
        results[label] = dict(frozen=refusal, frozen_blind_policy=previous_policy, checker=report, certificate=cert,
                              certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                              axiom_free_native_audits=names, native=rows)
    result = dict(frozen_commit=PIN, samples=results)
    destination = HERE / 'results.json'
    if record:
        destination.write_text(json.dumps(result, indent=2, sort_keys=True) + '\n')
    saved = json.loads(destination.read_bytes())
    require(comparable_result(saved) == comparable_result(result),
            'Evidence drift outside permitted inter-file ordering')
    for label, sample in saved['samples'].items():
        if sample['native'] != results[label]['native']:
            audit(work, (HERE / sample['certificate']).read_text(), label == 'repair', sample['native'])
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    parser.add_argument('--output', type=Path, help='save the actual ordered events for this run')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        result = replay(Path(tmp), args.record)
    if args.output:
        args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + '\n')
    for label, sample in result['samples'].items():
        for row in sample['native']:
            case = row['bad_target'] or 'all present'
            trace = ', '.join(path for _, path in row['mutations']) or '(none)'
            print(f"{label}, {case}: exit {row['exit_code']}, target write opens: {trace}")
    print('Autoflake original counterexample and preflight repair verified against eight real CLI runs.')
