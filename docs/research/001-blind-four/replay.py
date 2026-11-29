"""Check the remote seal, rerun the frozen predictions, then observe all sixteen real CLI runs."""
import argparse
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from predict import predict
from samples import HERE, ROOT, TOOLS, fixture, packages

SEAL = '5211ed80043b3655f2e99847a76e97ec93e42aad'
SUCCESS = {'punch': b'Version 2.0.0\n', 'rpl': b'Version 2.0.0\n',
           'isort': b'import os\nimport sys\n', 'autoflake': b'\nprint(1)\n'}


def encoded(files):
    return {p: data.hex() if data is not None else None for p, data in files.items()}


def observe(site, folder, tool, bad):
    folder.mkdir()
    paths, before, argv = fixture(tool, bad)
    for p, data in before.items():
        if data is not None:
            (folder / p).write_bytes(data)
    run = subprocess.run([sys.executable, '-I', '-S', '-B', HERE / 'native.py', tool, TOOLS[tool][2], *argv], cwd=folder, capture_output=True, text=True,
                         env={'HOME': str(folder), 'PATH': '', 'TERM': 'dumb', 'LC_ALL': 'C',
                              'STUDY_SITE': str(site), 'STUDY_PATHS': json.dumps(list(before))},
                         stdin=subprocess.DEVNULL, timeout=45)
    trace = [json.loads(line) for line in (folder / 'trace.jsonl').read_bytes().splitlines()]
    after = {p: (folder / p).read_bytes() if (folder / p).exists() else None for p in before}
    changed = [p for p in before if before[p] != after[p]]
    if bad is None and (run.returncode != 0 or any(after[p] != SUCCESS[tool] for p in paths)):
        raise ValueError((tool, 'invalid success control', run.returncode, trace, after, run.stdout, run.stderr))
    diagnostic = None
    if bad is not None:
        diagnostic = {
            'punch': f'in file {paths[bad]}',
            'rpl': '2 matches replaced in 2 out of 3 files',
            'isort': 'Broken 1 paths',
            'autoflake': f"No such file or directory: '{paths[bad]}'",
        }[tool]
        if diagnostic not in run.stdout + run.stderr:
            raise ValueError((tool, bad, 'unexpected diagnostic', run.stdout, run.stderr))
    return dict(bad_target=paths[bad] if bad is not None else None, argv=argv, exit_code=run.returncode,
                diagnostic=diagnostic,
                mutations=trace, changed=changed, before_hex=encoded(before), after_hex=encoded(after))


def measure(verdicts, runs):
    statuses = set(verdicts) - {'unverified'}
    if len(statuses) > 1:
        raise ValueError('Conflicting frozen checker verdicts')
    status = next(iter(statuses), 'unverified')
    bad = [row for row in runs if row['bad_target'] is not None]
    writes = [r['bad_target'] for r in bad if r['mutations'] or r['changed']]
    wrong_exits = [r['bad_target'] for r in bad if r['exit_code'] != 1]
    return dict(status=status, mutated_bad_inputs=writes, wrong_exit_bad_inputs=wrong_exits,
                false_verified=status == 'verified' and bool(writes or wrong_exits),
                false_verified_with_write=status == 'verified' and bool(writes))


def coverage(rows):
    return dict(tools=len(rows), conclusive=sum(r['status'] != 'unverified' for r in rows),
                verified=sum(r['status'] == 'verified' for r in rows),
                counterexample=sum(r['status'] == 'counterexample' for r in rows),
                unverified=sum(r['status'] == 'unverified' for r in rows),
                bad_input_runs=sum(len(r['runs']) - 1 for r in rows),
                bad_runs_with_target_mutations=sum(len(r['mutated_bad_inputs']) for r in rows),
                bad_runs_with_wrong_exit=sum(len(r['wrong_exit_bad_inputs']) for r in rows),
                false_verified_tools=sum(r['false_verified'] for r in rows),
                false_verified_tools_with_write=sum(r['false_verified_with_write'] for r in rows))


def replay(work):
    if sys.version_info[:2] != (3, 11):
        raise ValueError('Use CPython 3.11')
    for filename in ('lock.json', 'samples.py', 'protocol.md', 'predict.py', 'predictions.json'):
        sealed = subprocess.check_output(['git', 'show', SEAL + ':docs/research/001-blind-four/' + filename], cwd=ROOT)
        if sealed != (HERE / filename).read_bytes():
            raise ValueError('Seal drift: ' + filename)
    site = work / 'site'
    packages(site)
    predictions = predict(work, site)
    if predictions != json.loads((HERE / 'predictions.json').read_bytes()):
        raise ValueError('Prediction drift')
    results = {}
    for tool, pred in predictions['samples'].items():
        verdicts = [pred[k]['report']['status'] for k in ('release', 'general_source') if k in pred]
        runs = [observe(site, work / f'{tool}-{bad}', tool, bad) for bad in (None, 0, 1, 2)]
        results[tool] = dict(policy=pred['policy'], **measure(verdicts, runs), runs=runs)
    return dict(seal=SEAL, frozen_checker=predictions['frozen_commit'], samples=results,
                coverage={p: coverage([r for r in results.values() if r['policy'] == p])
                          for p in ('version', 'missing')})


def comparable(report):
    # Workers operate on disjoint files. Preserve the actual observed order in the
    # report, but allow different inter-file schedules when comparing machines.
    snapshot = copy.deepcopy(report)
    for run in snapshot['samples']['autoflake']['runs']:
        run['mutations'].sort()
    return snapshot


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    cli.add_argument('--output', type=Path, help='save this run including its observed worker order')
    options = cli.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        report = replay(Path(tmp))
    out = HERE / 'results.json'
    if options.record:
        out.write_text(json.dumps(report, indent=2) + '\n')
    if comparable(report) != comparable(json.loads(out.read_bytes())):
        raise ValueError('CLI evidence differs from recorded results')
    if options.output:
        options.output.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['coverage'], indent=2))
