"""Rebuild the repair, recheck both certificates and compare eight isolated CLI observations."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import runpy
import shutil
import subprocess
import sys
import zipfile
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BLIND = HERE.parent / '001-blind-four'
SPEC = HERE.parent / '001-version-clis/contract.json'
PIN = '35e86d3472af54e875de793f993d50d8e78dfd70'
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import baseline, check, invoke, require

builder = runpy.run_path(str(HERE / 'build.py'))
blind = runpy.run_path(str(BLIND / 'replay.py'))
PATHS, _, _ = blind['fixture']('rpl', None)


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
        lines.append('''theorem auditContract (d : BatchUpdate.Disk) (ps : List String)
            (p : String) (member : p ∈ ps) (bad : Rpl.patch (d p) = none) :
            let r := Rpl.repaired d ps
            r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
          cliRejectsMismatch d ps p member bad''')
    else:
        lines.append(r'''theorem auditContract :
            let d := Rpl.firstMismatch
            let r := Rpl.original d ["first.txt", "middle.txt", "last.txt"]
            r.mismatch = some "first.txt" ∧ r.exitCode = 0 ∧ r.writes = ["middle.txt", "last.txt"] ∧
            r.disk "first.txt" = d "first.txt" ∧ r.disk "middle.txt" = "Version 2.0.0\n" ∧
            r.disk "last.txt" = "Version 2.0.0\n" ∧ r.disk "middle.txt" ≠ d "middle.txt" := reviewedContract''')
    for i, row in enumerate(rows):
        def string(h):
            return json.dumps(bytes.fromhex(h).decode('ascii'))
        before = ''.join(f'if p = {json.dumps(p)} then {string(h)} else '
                         for p, h in row['before_hex'].items()) + '""'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        require(all(kind == 'os.rename' for kind, _ in row['mutations']), row)
        writes = json.dumps([p for _, p in row['mutations']])
        facts = [f'r.mismatch = {failed}', f'r.exitCode = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {string(h)}' for p, h in row['after_hex'].items())
        name = f'auditRun{i}'
        names.append(name)
        schedule = 'repaired' if fixed else 'original'
        lines.append(f'theorem {name} : let d : BatchUpdate.Disk := fun p => {before}\n'
                     f'    let r := Rpl.{schedule} d {json.dumps(PATHS)}\n'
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


def observe(site, folder, bad, fixed):
    if not fixed or bad is None:
        return blind['observe'](site, folder, 'rpl', bad)
    # The repaired CLI emits a per-target diagnostic before its usual summary.
    paths, before, argv = blind['fixture']('rpl', bad)
    folder.mkdir()
    for name, data in before.items():
        (folder / name).write_bytes(data)
    result = subprocess.run([sys.executable, '-I', '-S', '-B', BLIND / 'native.py', 'rpl', 'rpl:main', *argv],
                            cwd=folder, env={'HOME': str(folder), 'PATH': '', 'TERM': 'dumb', 'LC_ALL': 'C',
                                             'STUDY_SITE': str(site), 'STUDY_PATHS': json.dumps(list(before))},
                            stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=45)
    diagnostic = 'Required pattern did not match ' + paths[bad]
    require(diagnostic in result.stderr, result.stderr)
    after = {name: (folder / name).read_bytes() for name in before}
    trace = [json.loads(line) for line in (folder / 'trace.jsonl').read_bytes().splitlines()]
    return dict(bad_target=paths[bad], argv=argv, exit_code=result.returncode, diagnostic=diagnostic,
                mutations=trace, changed=[p for p in before if before[p] != after[p]],
                before_hex=blind['encoded'](before), after_hex=blind['encoded'](after))


def replay(work, record):
    require(sys.version_info[:2] == (3, 11), 'Use CPython 3.11')
    require('version 4.19.0,' in invoke(['lean', '--version'], work).stdout, 'Use Lean 4.19.0')
    original = builder['ORIGINAL']
    lock = frozen('lock.json')
    require(json.loads((BLIND / 'lock.json').read_bytes()) == lock, 'Frozen dependency lock drift')
    site = work / 'site'
    blind['packages'](site)
    repair = work / original.name
    builder['build'](repair)
    for name in lock:
        if name.lower().startswith(('chainstream-', 'chardet-', 'regex-')):
            shutil.copyfile(original.parent / name, work / name)
    old = baseline(work, ROOT, PIN)
    install = work / 'installed'
    invoke(['node', ROOT / 'bin/brooks-lint.mjs', 'install', '--dir', install], work)
    checker = install / 'brooks-verify/scripts/verify_batch.py'
    history = {r['bad_target']: r for r in frozen('results.json')['samples']['rpl']['runs']}
    results = {}
    for label, source in [('original', original), ('repair', repair)]:
        fixed = label == 'repair'
        refusal = check(old, source, SPEC, work, 'unverified')
        report = check(checker, source, SPEC, work, 'verified' if fixed else 'counterexample')
        require(Path(report.pop('source')) == source and report['contract'] == json.loads(SPEC.read_bytes()) and
                report['source_sha256'] == hashlib.sha256(source.read_bytes()).hexdigest(), report)
        if fixed:
            with zipfile.ZipFile(source) as archive:
                archive.extractall(site)
        rows = [observe(site, work / f'{label}-{i}', i, fixed) for i in (0, 1, 2, None)]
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
        archives = report['archive_sha256']
        wheel_tag = 'macosx' if platform.system() == 'Darwin' else 'manylinux'
        expected = {n: h for n, h in lock.items() if n.lower().startswith(('chainstream-', 'chardet-')) or
                    (n.lower().startswith('regex-') and wheel_tag in n)}
        require(archives == {**expected, source.name: report['source_sha256']}, archives)
        # Both supported platforms verify their own native wheel against the same sealed lock.
        report['archive_sha256'] = {**{n: h for n, h in archives.items() if not n.lower().startswith('regex-')},
                                    'regex platform choices': {n: h for n, h in lock.items()
                                                                  if n.lower().startswith('regex-')}}
        program = report.pop('lean_certificate')
        names = audit(work, program, fixed, rows)
        cert = label + '.lean'
        evidence(cert, program.encode(), record)
        results[label] = dict(frozen=refusal, checker=report, certificate=cert,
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
    print('Rpl original counterexample and preflight repair verified against eight real CLI runs.')
