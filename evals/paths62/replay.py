"""Check exports or replay one observation inside an external offline sandbox."""
import hashlib
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile

kit = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
mode = sys.argv[2:]
if '--supplement' in mode:
    kit = kit / 'supplement'
    mode.remove('--supplement')
if mode not in ([], ['--offline'], ['--challenges'], ['--probes']):
    raise SystemExit('Unknown mode')
registered = json.loads((kit / 'registration.json').read_text())
cases = json.loads((kit / 'cases.json').read_text())
keys = json.loads((kit / 'oracle.json').read_text())


def verify(case):
    folder = root / case['id']
    tree = {str(p.relative_to(folder)): p.read_text() for p in folder.rglob('*')
            if p.is_file() and p.suffix != '.pyc'}
    digest = hashlib.sha256(json.dumps(tree, sort_keys=True).encode()).hexdigest()
    if digest != registered['inputs'][case['id']]:
        raise ValueError(case['id'])


def observe(case, key, side, statement):
    with tempfile.TemporaryDirectory(dir=root) as temp:
        work = shutil.copytree(root / case['id'] / side, Path(temp) / 'src')
        setup = f"import sys\nsys.path[:0]=['.', {str(root / 'dep')!r}]\n" + key['setup']
        script = "try:exec(" + repr(setup + '\n' + statement) + ")\n" + (
            'except Exception as e:print(type(e).__name__,str(e).split(" (/")[0])')
        output = subprocess.check_output([sys.executable, '-ISB', '-c', script],
                                         cwd=work, timeout=8, text=True)
        return output.strip().replace(str(work), '<root>')


for case, key in zip(cases, keys):
    verify(case)
    if mode == ['--offline']:
        checks = ['print(repr(' + key[k] + '))' for k in ('witness', 'control')]
        checks.extend(test + ';print("pass")' for test in case['tests'])
        results = [[observe(case, key, side, check) for check in checks]
                   for side in ('base', 'current')]
        print(case['id'], results, flush=True)


if mode == ['--challenges']:
    for tag, code in runpy.run_path(str(kit / 'challenges.py'))['checks'].items():
        case = cases[int(tag[1:3]) - 1]
        statement = ('try:exec(' + repr(code) +
                     ')\nexcept Exception as e:print(type(e).__name__,str(e))')
        for side in ('base', 'current'):
            print(case['id'], side, observe(case, {'setup': ''}, side, statement))

if mode == ['--probes']:
    import ast
    variants = runpy.run_path(str(kit / 'variants.py'))['variants']
    baseline = (kit / 'observations.txt').read_text().splitlines()
    for case, key, line in zip(cases, keys, baseline):
        if case['track'] != 'test':
            continue
        current = ast.literal_eval(line[4:])[1]
        for arm in 'ABC':
            tag = case['id'] + arm
            result = []
            for j, expr in enumerate(variants.get(tag, (None, None))):
                if not expr:
                    expr = key[('witness', 'control')[j]] + ' == ' + current[j]
                check = expr if '\nassert ' in expr else 'assert ' + expr
                for side in ('base', 'current'):
                    value = observe(case, key, side, check + ';print("pass")')
                    result.append(value.split()[0])
            print(tag, *result)
