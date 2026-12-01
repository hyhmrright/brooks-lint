"""Predeclared inputs for the integration holdout."""
from pathlib import Path
import hashlib
import json
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = 'a336f42626f8ea624837b9ecd7473bb4b0bf504f'
CONTRACTS = {'version': '001-version-clis', 'missing': '001-pyupgrade'}
TOOLS = {
    'repren': ('version', 'repren-2.0.0-py3-none-any.whl', 'repren:main'),
    'autopep8': ('missing', 'autopep8-2.3.2-py2.py3-none-any.whl', 'autopep8:main'),
}


def packages(site):
    lock = json.loads((HERE / 'lock.json').read_bytes())
    files = {p.name: p for p in (HERE / 'distributions').iterdir()}
    if files.keys() != lock.keys():
        raise ValueError('Unexpected wheel inventory')
    for name, path in files.items():
        if hashlib.sha256(path.read_bytes()).hexdigest() != lock[name]:
            raise ValueError(name)
        with zipfile.ZipFile(path) as archive:
            archive.extractall(site)


def fixture(tool, bad):
    if tool == 'repren':
        names = ['first.txt', 'middle.txt', 'last.txt']
        args = ['--literal', '--from=1.0.0', '--to=2.0.0']
        old, new, invalid = b'Version 1.0.0\n', b'Version 2.0.0\n', b'Version 0.9.0\n'
    else:
        names = ['first.py', 'middle.py', 'last.py']
        args = ['--in-place']
        old, new, invalid = b'x=1\n', b'x = 1\n', None
    before = dict.fromkeys(names, old)
    if bad is not None:
        before[names[bad]] = invalid
    return names, before, args + names, new
