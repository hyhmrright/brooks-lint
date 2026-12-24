"""Verify exports and replay one probe in an externally isolated interpreter."""
import hashlib
import json
from pathlib import Path
import sys

kit = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
cases = json.loads((kit / 'cases.json').read_text())
keys = json.loads((kit / 'oracle.json').read_text())
registration = json.loads((kit / 'registration.json').read_text())
for case in cases:
    folder = root / case['id']
    tree = {str(p.relative_to(folder)): p.read_text() for p in folder.rglob('*')
            if p.is_file() and p.suffix != '.pyc'}
    digest = hashlib.sha256(json.dumps(tree, sort_keys=True).encode()).hexdigest()
    if digest != registration['inputs'][case['id']]:
        raise ValueError(case['id'])

if len(sys.argv) == 2:
    print('Verified all 42 exports.')
    sys.exit()

identifier, side, index = sys.argv[2:]
if side not in ('base', 'current') or not sys.flags.isolated or not sys.flags.dont_write_bytecode:
    raise SystemExit('Run with python3.11 -IB inside a disposable sandbox.')
case = next(c for c in cases if c['id'] == identifier)
key = next(k for k in keys if k['id'] == identifier)
probes = ['print(repr(' + key[name] + '))' for name in ('witness', 'control')]
probes.extend(test + '\nprint("pass")' for test in case['tests'])
sys.path[:0] = [str(root / identifier / side), str(root / 'dep')]
if index == 'challenge':
    import runpy
    snippet = runpy.run_path(str(kit / 'challenges.py'))['cases'][identifier]
elif index in ('candidate', 'neighbor'):
    import runpy
    variants = runpy.run_path(str(kit / 'variants.py'))['variants']
    setup, witness, control = variants.get(identifier, ('', None, None))
    expr = (witness or key['witness']) if index == 'candidate' else (control or key['control'])
    snippet = key['setup'] + '\n' + setup + '\nassert ' + expr + '\nprint("pass")'
else:
    snippet = key['setup'] + '\n' + probes[int(index)]
try:
    exec(snippet)
except Exception as exc:
    print(type(exc).__name__, str(exc).split(" (/", 1)[0])
