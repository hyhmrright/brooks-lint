"""Verify the seal and compare the frozen predictions with sixteen isolated CLI runs."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from predict import predict
from samples import HERE, ROOT, TOOLS, fixture, packages

SEAL = '2cfbe3eed97daab0a2fbca3156a277c473658d0d'
NATIVE = HERE.parent / '001-blind-four/native.py'


def check_seal():
    for name in ('samples.py', 'lock.json', 'predictions.json', 'predict.py', 'protocol.md'):
        expected = subprocess.check_output(['git', 'show', f'{SEAL}:docs/research/001-blind-next/{name}'], cwd=ROOT)
        if (HERE / name).read_bytes() != expected:
            raise ValueError('Seal drift: ' + name)
    hook = subprocess.check_output(['git', 'show', f'{SEAL}:docs/research/001-blind-four/native.py'], cwd=ROOT)
    if NATIVE.read_bytes() != hook:
        raise ValueError('Audit hook drift')


def observe(work, site, tool, bad):
    paths, before, args, expected = fixture(tool, bad)
    folder = work / f'{tool}-{bad}'
    folder.mkdir()
    for path, data in before.items():
        if data is not None:
            (folder / path).write_bytes(data)
    run = subprocess.run([sys.executable, '-I', '-S', '-B', NATIVE, tool, TOOLS[tool][2], *args],
                         cwd=folder, env={'STUDY_PATHS': json.dumps(paths), 'STUDY_SITE': str(site),
                                          'PATH': '', 'HOME': str(folder), 'LC_ALL': 'C', 'TERM': 'dumb'},
                         stdin=subprocess.DEVNULL, capture_output=True, timeout=45)
    mutations = [json.loads(line) for line in (folder / 'trace.jsonl').read_bytes().splitlines()]
    after = {p: (folder / p).read_bytes() if (folder / p).exists() else None for p in paths}
    changed = [p for p in paths if after[p] != before[p]]
    def encoded(contents):
        return {p: b.hex() if b is not None else None for p, b in contents.items()}
    valid = bad is None
    control_ok = run.returncode == 0 and all(b == expected for b in after.values())
    if valid and not control_ok:
        raise ValueError((tool, 'success control', run.returncode, after, run.stderr, run.stdout))
    diagnostic = None
    if not valid and TOOLS[tool][0] == 'missing':
        diagnostic = (f'ERROR: {paths[bad]} does not exist' if tool == 'ssort'
                      else f"FileNotFoundError: [Errno 2] No such file or directory: '{paths[bad]}'")
        if diagnostic.encode() not in run.stderr:
            raise ValueError((tool, 'unexpected failure', run.stderr))
    return dict(argv=args, diagnostic=diagnostic, bad_target=None if valid else paths[bad], exit_code=run.returncode,
                mutations=mutations, changed=changed, before_hex=encoded(before), after_hex=encoded(after),
                conforms=control_ok if valid else run.returncode == 1 and not mutations and not changed)


def summarize(samples):
    coverage = {}
    for policy in ('version', 'missing'):
        group = [s for s in samples.values() if s['policy'] == policy]
        bad = [r for s in group for r in s['runs'] if r['bad_target'] is not None]
        coverage[policy] = dict(tools=len(group), conclusive=sum(s['status'] != 'unverified' for s in group),
                                verified=sum(s['status'] == 'verified' for s in group),
                                counterexample=sum(s['status'] == 'counterexample' for s in group),
                                unverified=sum(s['status'] == 'unverified' for s in group),
                                false_verified_tools=sum(s['false_pass'] for s in group),
                                false_verified_with_write=sum(s['false_pass_with_write'] for s in group),
                                bad_runs=len(bad), violated=sum(not r['conforms'] for r in bad),
                                target_mutations=sum(bool(r['mutations']) for r in bad),
                                changed_bytes=sum(bool(r['changed']) for r in bad),
                                wrong_exit=sum(r['exit_code'] != 1 for r in bad))
    return coverage


def replay(work):
    if sys.version_info[:2] != (3, 11) or os.name != 'posix':
        raise ValueError('Use POSIX CPython 3.11')
    check_seal()
    site = work / 'site'
    packages(site)
    predictions = predict(work, site)
    if predictions != json.loads((HERE / 'predictions.json').read_bytes()):
        raise ValueError('Frozen prediction drift')
    samples = {}
    for tool, prediction in predictions['samples'].items():
        verdicts = {prediction[k]['report']['status'] for k in ('release', 'general_source') if k in prediction}
        conclusive = verdicts - {'unverified'}
        if len(conclusive) > 1:
            raise ValueError((tool, 'conflicting verdicts', verdicts))
        status = next(iter(conclusive), 'unverified')
        rows = [observe(work, site, tool, bad) for bad in (None, 0, 1, 2)]
        invalid = [r for r in rows if r['bad_target'] and not r['conforms']]
        samples[tool] = dict(policy=prediction['policy'], status=status, runs=rows,
                             false_pass=status == 'verified' and bool(invalid),
                             false_pass_with_write=status == 'verified' and any(r['mutations'] or r['changed'] for r in invalid))
    return dict(seal=SEAL, checker=predictions['frozen_commit'], samples=samples, coverage=summarize(samples))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        result = replay(Path(tmp))
    target = HERE / 'results.json'
    if args.record:
        target.write_text(json.dumps(result, indent=2) + '\n')
    if result != json.loads(target.read_bytes()):
        raise ValueError('Native or coverage evidence drift')
    print(json.dumps(result['coverage'], indent=2))
