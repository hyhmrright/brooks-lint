"""Replay a pinned missing-input wheel, its repair and the fourth holdout observations."""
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

from checker_replay import baseline, check, invoke, require

BLIND = Path(__file__).resolve().parent.parent / '001-blind-next'
ROOT = BLIND.parents[2]
blind = runpy.run_path(str(BLIND / 'replay.py'))


def frozen_json(pin, filename):
    return json.loads(subprocess.check_output(['git', 'show', pin + ':docs/research/001-blind-next/' + filename],
                                             cwd=ROOT))


def lean_value(raw):
    return 'none' if raw is None else '(some ' + json.dumps(bytes.fromhex(raw).decode()) + ')'


def evidence(file, data, record):
    if record:
        file.write_bytes(data)
    require(file.read_bytes() == data, f'Evidence drift: {file.name}')


def observations(work, site, prefix, tool, history):
    original = prefix == 'original'
    folder = work / prefix
    folder.mkdir()
    rows = [blind['observe'](folder, site, tool, i) for i in (0, 1, 2, None)]

    for row in rows:
        prev = history[row['bad_target']]
        if original or row['bad_target'] is None:
            require(row == prev, row)
        else:
            require(row['before_hex'] == prev['before_hex'] and row['exit_code'] == 1 and
                    row['after_hex'] == row['before_hex'] and row['mutations'] == row['changed'] == [], row)
    return rows


def replay(work, record, here, tool, pin, dependency, witness_cases, audit):
    builder = runpy.run_path(str(here / 'build.py'))
    spec = here / 'contract.json'
    history = {r['bad_target']: r for r in frozen_json(pin, 'results.json')['samples'][tool]['runs']}
    require(sys.version_info[:2] == (3, 11) and os.name == 'posix', 'Use POSIX CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    site = work / 'site'
    blind['check_seal']()
    original = builder['ORIGINAL']
    dep, = original.parent.glob(dependency + '-*.whl')
    lock = frozen_json(pin, 'lock.json')
    for wheel in (original, dep):
        require(hashlib.sha256(wheel.read_bytes()).hexdigest() == lock[wheel.name], wheel.name)
        with zipfile.ZipFile(wheel) as archive:
            archive.extractall(site)
    repair = work / original.name
    builder['build'](repair)
    shutil.copyfile(dep, work / dep.name)
    old = baseline(work, ROOT, pin)
    previous = check(old, original, here.parent / '001-pyupgrade/contract.json', work, 'unverified')
    require(previous == frozen_json(pin, 'predictions.json')['samples'][tool]['release']['report'],
            'Sealed release prediction drift')
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    results = {}
    for label, wheel in [('original', original), ('repair', repair)]:
        fixed = label == 'repair'
        refusal = check(old, wheel, spec, work, 'unverified')
        report = check(checker, wheel, spec, work, 'verified' if fixed else 'counterexample')
        digest = hashlib.sha256(wheel.read_bytes()).hexdigest()
        require(Path(report.pop('source')) == wheel and report['contract'] == json.loads(spec.read_bytes()) and
                report['source_sha256'] == digest and report['archive_sha256'] ==
                {wheel.name: digest, dep.name: hashlib.sha256(dep.read_bytes()).hexdigest()}, 'Artifact binding drift')
        if fixed:
            with zipfile.ZipFile(repair) as archive:
                archive.extractall(site)
        rows = observations(work, site, label, tool, history)
        if not fixed:
            witnesses = [dict(failed_target=r['bad_target'], exit=r['exit_code'], writes=[p for _, p in r['mutations']])
                         for r in rows if r['bad_target'] in witness_cases]
            require(report['witnesses'] == witnesses, 'Checker witness differs from native trace')
        program = report.pop('lean_certificate')
        audits = audit(work, program, fixed, rows)
        cert = label + '.lean'
        evidence(here / cert, program.encode(), record)
        results[label] = dict(frozen=refusal, checker=report, certificate=cert,
                              certificate_sha256=hashlib.sha256(program.encode()).hexdigest(),
                              axiom_free_audits=audits, native=rows)
    result = dict(frozen_commit=pin, frozen_blind_policy=previous, lean='4.19.0', samples=results)
    evidence(here / 'results.json', (json.dumps(result, indent=2) + '\n').encode(), record)


def run(here, tool, pin, dependency, witness_cases, audit):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record, here, tool, pin, dependency, witness_cases, audit)
    print(f'{tool}: upstream witnesses and repair proof verified against 8 real CLI runs.')
