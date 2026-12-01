"""Rebuild sedeuce, compare the frozen checker, and recheck eight native traces with Lean."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = 'ea943c00d660d6dc5daa6eb0669cb218d16ae845'
SPEC = HERE.parent / '001-version-clis/contract.json'
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require
from missing_wheel_replay import blind, evidence, frozen_json, observations

builder = runpy.run_path(str(HERE / 'build.py'))
PATHS, _, _, _ = blind['fixture']('sedeuce', None)


def lean_string(value):
    return json.dumps(bytes.fromhex(value).decode('ascii'))


def audit(work, program, fixed, rows):
    lines = [program, 'set_option maxRecDepth 8192']
    if fixed:
        lines.append('''theorem auditContract (d : BatchUpdate.Disk) (ps : List String) (p : String)
            (hp : p ∈ ps) (bad : Sedeuce.patch (d p) = none) :
            let r := Sedeuce.repaired d ps
            r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.events = [] ∧ r.writes = [] ∧ r.disk = d :=
          reviewedSedeuceContract d ps p hp bad''')
    else:
        lines.append('theorem auditContract : Sedeuce.firstWitness := reviewedContract')
    names = []
    for i, row in enumerate(rows):
        before = ''.join(f'if p = {json.dumps(p)} then {lean_string(h)} else '
                         for p, h in row['before_hex'].items()) + '""'
        events = ', '.join(f'({json.dumps(event)}, {json.dumps(p)})' for event, p in row['mutations'])
        writes = json.dumps([p for event, p in row['mutations'] if event == 'open'])
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        facts = [f'r.mismatch = {failed}', f'r.exitCode = {row["exit_code"]}', f'r.events = [{events}]',
                 f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {lean_string(h)}' for p, h in row['after_hex'].items())
        name = f'auditRun{i}'
        names.append(name)
        schedule = 'repaired' if fixed else 'original'
        lines.append(f'theorem {name} : let d : BatchUpdate.Disk := fun p => {before}\n'
                     f'    let r := Sedeuce.{schedule} d {json.dumps(PATHS)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
    lines.extend('#print axioms ' + name for name in ['auditContract', *names])
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    result = invoke(['lean', path], work, check=False)
    expected = [("'auditContract' depends on axioms: [propext]" if fixed
                 else "'auditContract' does not depend on any axioms")]
    expected.extend(f"'{name}' does not depend on any axioms" for name in names)
    require(result.returncode == 0 and not result.stderr and result.stdout.strip().splitlines() == expected,
            result.stdout + result.stderr)
    return names


def replay(work, record):
    require(sys.version_info[:2] == (3, 11) and os.name == 'posix', 'Use POSIX CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    blind['check_seal']()
    original = builder['ORIGINAL']
    lock = frozen_json(PIN, 'lock.json')
    require(hashlib.sha256(original.read_bytes()).hexdigest() == lock[original.name], original)
    repair = work / original.name
    builder['build'](repair)
    frozen = baseline(work, ROOT, PIN)
    sealed = frozen_json(PIN, 'predictions.json')['samples']['sedeuce']
    history = {r['bad_target']: r for r in frozen_json(PIN, 'results.json')['samples']['sedeuce']['runs']}
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    samples = {}
    for label, wheel in [('original', original), ('repair', repair)]:
        fixed = label == 'repair'
        site = work / ('site-' + label)
        with zipfile.ZipFile(wheel) as archive:
            archive.extractall(site)
        previous = check(frozen, wheel, SPEC, work, 'unverified')
        if not fixed:
            module = site / 'sedeuce/__main__.py'
            general = check(frozen, module, HERE.parent / 'logic-lens-001/contract.json', work, 'unverified')
            require(previous == sealed['release']['report'] and general == sealed['general_source']['report'] and
                    hashlib.sha256(module.read_bytes()).hexdigest() == sealed['general_source']['sha256'],
                    'Frozen blind prediction drift')
        report = check(checker, wheel, SPEC, work, 'verified' if fixed else 'counterexample')
        digest = hashlib.sha256(wheel.read_bytes()).hexdigest()
        require(Path(report.pop('source')) == wheel and report['contract'] == json.loads(SPEC.read_bytes()) and
                report['source_sha256'] == digest and report['archive_sha256'] == {wheel.name: digest}, report)
        rows = observations(work, site, label, 'sedeuce', history)
        if not fixed:
            first = rows[0]
            events = first['mutations']
            witness = dict(failed_target=first['bad_target'], exit=first['exit_code'],
                           writes=[p for event, p in events if event == 'open'], events=events)
            require(report['witnesses'] == [witness], report)
        program = report.pop('lean_certificate')
        names = audit(work, program, fixed, rows)
        certificate = label + '.lean'
        evidence(HERE / certificate, program.encode(), record)
        samples[label] = dict(frozen=previous, checker=report, certificate=certificate,
                              certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                              axiom_free_native_audits=names, native=rows)
    result = dict(frozen_commit=PIN, frozen_general=general, lean='4.19.0', samples=samples)
    evidence(HERE / 'results.json', (json.dumps(result, indent=2) + '\n').encode(), record)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print('sedeuce: original counterexample and staged repair verified against 8 native delete/write traces.')
