"""Build the repair, check both verifier revisions, and replay the original and repaired CLIs."""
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
sys.path.insert(0, str(HERE))
from build import ORIGINAL, build

prior = runpy.run_path(str(HERE.parent / '001-version-clis/replay.py'))
blind = prior['blind']
ROOT, SPEC, TARGETS = prior['ROOT'], prior['SPEC'], prior['TARGETS']
require, check, invoke = prior['require'], prior['check'], prior['invoke']
PIN = '6c36288386341c253761a4d3ec1573790d35a7c4'


def freeze(work):
    directory = 'skills/brooks-verify/scripts'
    dest = work / 'frozen'
    dest.mkdir()
    paths = subprocess.check_output(['git', 'ls-tree', '--name-only', PIN + ':' + directory], cwd=ROOT)
    for name in paths.decode().splitlines():
        data = subprocess.check_output(['git', 'show', f'{PIN}:{directory}/{name}'], cwd=ROOT)
        (dest / name).write_bytes(data)
    return dest / 'verify_batch.py'


def config_failure(site, folder, staged):
    paths, data, args = blind['fixture']('bumpver', None)
    data['bumpver.toml'] += b'''"bumpver.toml" = ['^release_marker = {version}']\n'''
    run, row = blind['run_files'](site, folder, 'bumpver', data, args)
    diagnostic = "No match for pattern '^release_marker = MAJOR.MINOR.PATCH'"
    writes = [] if staged else paths
    require(run.returncode == 1 and diagnostic in run.stderr, run)
    require(row['mutations'] == [['open', p] for p in writes] and row['changed'] == writes, row)
    expected = {p: (b'version = 2.0.0\n' if p in writes else content).hex() for p, content in data.items()}
    require(row['after_hex'] == expected, row)
    return dict(row, missing='bumpver.toml', diagnostic=diagnostic)


def audit_repair(work, program, rows):
    lines = [program, 'set_option maxRecDepth 8192', """
theorem auditAnyMismatch (d : BatchUpdate.Disk) (targets : List BatchUpdate.Target)
    (bad : BatchUpdate.Target) (member : bad ∈ targets) (rejected : bad.patch (d bad.path) = none) :
    let r := VersionCLIs.bumpverStage d targets
    r.failure.isSome = true ∧ VersionCLIs.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d targets bad member rejected
#print axioms auditAnyMismatch"""]
    names = ['auditAnyMismatch']
    for index, row in enumerate(rows):
        claim = prior['measured_claim']('bumpver', row).replace('VersionCLIs.bumpver ', 'VersionCLIs.bumpverStaged ')
        name = 'native' + str(index)
        names.append(name)
        lines.extend([f'theorem {name} : {claim} := by decide', '#print axioms ' + name])
    path = work / 'RepairAudit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    require(run.returncode == 0 and not run.stderr and run.stdout.strip().splitlines() ==
            [f"'{name}' does not depend on any axioms" for name in names], run.stdout + run.stderr)
    return names


def replay(work, record):
    require(sys.version_info[:2] == (3, 11) and os.name == 'posix', 'Use POSIX CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    site = work / 'site'
    blind['packages'](site)
    require(SPEC.read_bytes() == subprocess.check_output(
        ['git', 'show', PIN + ':docs/research/001-version-clis/contract.json'], cwd=ROOT), 'Frozen contract changed')
    old = freeze(work)
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    original = check(old, ORIGINAL, SPEC, work, 'counterexample')
    require(check(checker, ORIGINAL, SPEC, work, 'counterexample') == original, 'Original verdict changed')
    cert = original['lean_certificate']
    historical = json.loads(subprocess.check_output(
        ['git', 'show', PIN + ':docs/research/001-version-clis/results.json'], cwd=ROOT))['samples']['bumpver']
    require(hashlib.sha256(cert.encode()).hexdigest() == historical['certificate_sha256'] and
            cert.encode() == (SPEC.parent / 'bumpver.lean').read_bytes(), 'Original certificate changed')
    cases = (0, 1, 2, None)
    before_fix = [blind['observe'](site, work / f'original-{i}', 'bumpver', i) for i in cases]
    require(before_fix == historical['native'] and original['witnesses'] == historical['checker']['witnesses'],
            'Original witnesses changed')
    prior['audit'](work, 'bumpver', cert, before_fix)
    original_config = config_failure(site, work / 'original-config', False)

    dist = work / 'repair'
    dist.mkdir()
    wheel = dist / ORIGINAL.name
    build(wheel)
    for name in original['archive_sha256']:
        if name != wheel.name:
            shutil.copyfile(ORIGINAL.parent / name, dist / name)
    frozen_repair = check(old, wheel, SPEC, work, 'unverified')
    fixed = check(checker, wheel, SPEC, work, 'verified')
    require(Path(fixed.pop('source')) == wheel and fixed['source_sha256'] == hashlib.sha256(wheel.read_bytes()).hexdigest()
            and fixed['contract'] == original['contract'] == json.loads(SPEC.read_bytes()) and
            fixed['archive_sha256'] == {**original['archive_sha256'], wheel.name: fixed['source_sha256']}
            and fixed['model'] == 'bumpver-staged-2024.1130', 'Artifact or contract mismatch')
    with zipfile.ZipFile(wheel) as archive:
        archive.extractall(site)
    after_fix = [blind['observe'](site, work / f'repair-{i}', 'bumpver', i) for i in cases]
    for old_row, row in zip(before_fix, after_fix):
        require(row['before_hex'] == old_row['before_hex'], row)
        if row['missing']:
            require(row['exit_code'] == 1 and row['after_hex'] == row['before_hex'] and
                    row['mutations'] == row['changed'] == [], row)
        else:
            require(row == old_row, 'Success behavior changed')
    fixed_config = config_failure(site, work / 'repair-config', True)
    require(fixed_config['before_hex'] == original_config['before_hex'], 'Config challenge drift')
    program = fixed.pop('lean_certificate')
    audits = audit_repair(work, program, after_fix + [fixed_config])
    prior['evidence'](HERE / 'repair.lean', program.encode(), record)
    result = dict(frozen_commit=PIN, lean='4.19.0', frozen_repair=frozen_repair,
                  original_certificate_sha256=historical['certificate_sha256'], original_witnesses=original['witnesses'],
                  original_native=before_fix, repair_checker=fixed, repair_native=after_fix,
                  repair_certificate_sha256=hashlib.sha256(program.encode()).hexdigest(), axiom_free_audits=audits,
                  configuration_mismatch=dict(original=original_config, repaired=fixed_config))
    prior['evidence'](HERE / 'results.json', (json.dumps(result, indent=2) + '\n').encode(), record)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    for key in ('LEAN_PATH', 'LEAN_SRC_PATH'):
        os.environ.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp), args.record)
    print('Original witnesses reproduced; staged repair verified; 10 native runs matched.')
