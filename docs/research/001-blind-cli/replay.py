"""Reproduce the sealed source verdicts, then run each CLI on fresh files."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from predict import ROOT, SOURCES, packages, predict

SEAL = 'e3f8eac7aaf466c4a5f42afacb3cea56cc52ecab'
OBSERVER = HERE.parent / '001-independent/holdout/native.py'


def fixture(tool, missing):
    suffix = 'py' if tool == 'pyupgrade' else 'txt'
    targets = [f'{name}.{suffix}' for name in ['first', 'middle', 'last']]
    data = {p: b'version = 1.0.0\n' for p in targets}
    if tool == 'tbump':
        config = "[version]\ncurrent = '1.0.0'\nregex = '(?P<major>\\d+)\\.(?P<minor>\\d+)\\.(?P<patch>\\d+)'\n"
        config += "[git]\nmessage_template = 'Bump to {new_version}'\ntag_template = 'v{new_version}'\n"
        data['tbump.toml'] = (config + ''.join(f"[[file]]\nsrc = '{p}'\n" for p in targets)).encode()
        args = ['--only-patch', '--non-interactive', '2.0.0']
    elif tool == 'bumpver':
        config = ('[bumpver]\ncurrent_version = "1.0.0"\nversion_pattern = "MAJOR.MINOR.PATCH"\n'
                  'commit = false\ntag = false\npush = false\n[bumpver.file_patterns]\n')
        data['bumpver.toml'] = (config + ''.join(f'''"{p}" = ['version = {{version}}']\n''' for p in targets)).encode()
        args = ['update', '--no-fetch', '--set-version', '2.0.0']
    else:
        data = {p: b"value = set([1, 2])\n" for p in targets}
        args = ['--py311-plus', '--exit-zero-even-if-changed', *targets]
    if missing is not None:
        data[targets[missing]] = None if tool == 'pyupgrade' else b'version absent\n'
    return targets, data, args


def run_files(site, folder, tool, before, args):
    folder.mkdir()
    for path, content in before.items():
        if content is not None:
            (folder / path).write_bytes(content)
    run = subprocess.run([sys.executable, '-I', '-S', '-B', OBSERVER,
                          site / tool / '__main__.py', json.dumps(list(before)), *args], cwd=folder,
                         env={'HOME': str(folder), 'PATH': '', 'LC_ALL': 'C', 'TERM': 'dumb'},
                         capture_output=True, text=True, timeout=30)
    mutations = json.loads((folder / 'trace.json').read_bytes())
    after = {p: (folder / p).read_bytes() if (folder / p).exists() else None for p in before}
    changed = [p for p in before if before[p] != after[p]]
    def encoded(files):
        return {p: content.hex() if content is not None else None for p, content in files.items()}
    row = dict(argv=args, exit_code=run.returncode, mutations=mutations, changed=changed,
               before_hex=encoded(before), after_hex=encoded(after))
    return run, row


def observe(site, folder, tool, missing):
    targets, before, args = fixture(tool, missing)
    run, row = run_files(site, folder, tool, before, args)
    failure_diagnostic = None
    if missing is None:
        expected_bytes = b'value = {1, 2}\n' if tool == 'pyupgrade' else b'version = 2.0.0\n'
        if run.returncode != 0 or any(row["after_hex"][p] != expected_bytes.hex() for p in targets):
            raise ValueError((tool, args, run.returncode, row, run.stdout, run.stderr))
    else:
        diagnostic = (run.stdout + run.stderr).replace(str(folder), '.')
        expected = {
            'bumpver': "No match for pattern 'version = MAJOR.MINOR.PATCH'",
            'tbump': f"Current version string: (1.0.0) not found in {targets[missing]}",
            'pyupgrade': f"FileNotFoundError: [Errno 2] No such file or directory: '{targets[missing]}'",
        }[tool]
        if run.returncode == 0 or expected not in diagnostic:
            raise ValueError((tool, missing, run.returncode, diagnostic))
        failure_diagnostic = expected
    return dict(missing=targets[missing] if missing is not None else None, argv=args, exit_code=run.returncode,
                diagnostic=failure_diagnostic, mutations=row['mutations'], changed=row['changed'],
                before_hex=row['before_hex'], after_hex=row['after_hex'])


def replay(work):
    if sys.version_info[:2] != (3, 11) or os.name != 'posix':
        raise RuntimeError('Use POSIX CPython 3.11')
    site = work / 'site'
    packages(site)
    predictions = predict(work, site)
    sealed = subprocess.check_output(['git', 'show', SEAL + ':docs/research/001-blind-cli/predictions.json'], cwd=ROOT)
    if sealed != (HERE / 'predictions.json').read_bytes() or predictions != json.loads(sealed):
        raise ValueError('Frozen prediction drift')
    results = {}
    for tool in SOURCES:
        verdict = predictions['samples'][tool]['report']['status']
        runs = [observe(site, work / f'{tool}-{m}', tool, m) for m in (None, 0, 1, 2)]
        violations = [r['missing'] for r in runs if r['missing'] and (r['mutations'] or r['changed'])]
        results[tool] = dict(verdict=verdict, runs=runs, native_counterexamples=violations,
                             false_verified=bool(verdict == 'verified' and violations))
    def coverage(tools):
        rows = [results[name] for name in tools]
        return dict(tools=len(rows), verified=sum(r['verdict'] == 'verified' for r in rows),
                    certified_counterexamples=sum(r['verdict'] == 'counterexample' for r in rows),
                    unverified=sum(r['verdict'] == 'unverified' for r in rows),
                    false_verified_tools=sum(r['false_verified'] for r in rows),
                    failed_runs=sum(v['exit_code'] != 0 for r in rows for v in r['runs']),
                    failed_runs_with_mutations=sum(len(r['native_counterexamples']) for r in rows))
    return dict(samples=results, coverage=dict(version_mismatch=coverage(['tbump', 'bumpver']),
                                               missing_input=coverage(['pyupgrade']), all_tools=coverage(SOURCES)))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        results = replay(Path(tmp))
    evidence = HERE / 'results.json'
    if args.record:
        evidence.write_text(json.dumps(results, indent=2) + '\n')
    if results != json.loads(evidence.read_bytes()):
        raise SystemExit('Native observations differ from the committed evidence')
    for tool, result in results["samples"].items():
        print(tool, result['verdict'], 'native counterexamples:', result['native_counterexamples'])
