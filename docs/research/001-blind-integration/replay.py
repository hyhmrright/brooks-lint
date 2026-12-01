"""Verify the sealed predictions and replay the eight sealed runs and four exploratory runs."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from predict import predict
from samples import HERE, ROOT, TOOLS, fixture, packages

SEAL = '1d3f9a0a83351784f7c879e3270e0394b8148d47'
HOOK = HERE.parent / '001-blind-four/native.py'


def observe(work, tool, bad, subdir=False):
    paths, before, argv, expected = fixture(tool, bad)
    folder = work / f'{tool}-{bad}-{subdir}'
    folder.mkdir()
    if subdir:
        (folder / 'data').mkdir()
        argv = argv[:-len(paths)] + ['data/' + p for p in paths]
        before = {'data/' + p: b for p, b in before.items()}
        paths = list(before)
    for name, data in before.items():
        if data is not None:
            (folder / name).write_bytes(data)
    run = subprocess.run(
        [sys.executable, '-P', '-s', '-S', '-B', HOOK, tool, TOOLS[tool][2], *argv],
        cwd=folder, stdin=subprocess.DEVNULL, capture_output=True, timeout=45,
        env={'PYTHONHASHSEED': '0', 'PATH': '', 'HOME': str(folder), 'LC_ALL': 'C', 'TERM': 'dumb',
             'STUDY_PATHS': json.dumps(paths), 'STUDY_SITE': str(work / 'site')})
    events = [json.loads(line) for line in (folder / 'trace.jsonl').read_bytes().splitlines()]
    after = {p: (folder / p).read_bytes() if (folder / p).exists() else None for p in paths}
    valid_control = run.returncode == 0 and all(v == expected for v in after.values())
    bare_failure = tool == 'repren' and not subdir
    if bare_failure and b"No such file or directory: ''" not in run.stderr:
        raise ValueError('Unexpected bare-path diagnostic')
    if bad is None and not valid_control and not bare_failure:
        raise ValueError((tool, 'failed success control', run.returncode, run.stderr, after))
    def hexes(snapshot):
        return {p: None if b is None else b.hex() for p, b in snapshot.items()}
    return dict(position=bad, argv=argv, exit_code=run.returncode, mutations=events,
                before_hex=hexes(before), after_hex=hexes(after),
                conforms=valid_control if bad is None else run.returncode == 1 and not events and before == after)


def replay(work):
    if sys.version_info[:2] != (3, 11) or os.name != 'posix':
        raise RuntimeError('Requires POSIX CPython 3.11')
    for path in [HOOK, HERE.parent / '001-blind-next/predict.py',
                 *(HERE / n for n in ('samples.py', 'predict.py', 'lock.json', 'protocol.md', 'predictions.json'))]:
        sealed = subprocess.check_output(['git', 'show', f'{SEAL}:{path.relative_to(ROOT)}'], cwd=ROOT)
        if sealed != path.read_bytes():
            raise ValueError(f'Seal drift at {path}')
    packages(work / 'site')
    result = predict(work, work / 'site')
    if result != json.loads((HERE / 'predictions.json').read_bytes()):
        raise ValueError('Frozen checker drift')
    rows = {tool: [observe(work, tool, bad) for bad in (0, 1, 2, None)] for tool in TOOLS}
    rows['repren-subdirectory-followup'] = [observe(work, 'repren', bad, True) for bad in (0, 1, 2, None)]
    return rows


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        results = replay(Path(tmp))
    evidence = HERE / 'results.json'
    if sys.argv[1:] == ['--record']:
        evidence.write_text(json.dumps(results, indent=2) + '\n')
    if results != json.loads(evidence.read_bytes()):
        raise ValueError('Native evidence drift')
    for name, rows in results.items():
        print(name, [(r['exit_code'], len(r['mutations']), r['conforms']) for r in rows])
