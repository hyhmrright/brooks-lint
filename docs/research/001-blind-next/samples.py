"""Pinned artifacts, entry points, fixtures and success oracles. No CLI imports."""
import hashlib
import json
from pathlib import Path
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = 'c49d5a3ea16af096ba72b6b182aa75f3a67ebb51'
TOOLS = {
    'sedeuce': ('version', 'sedeuce-0.1.1-py3-none-any.whl', 'sedeuce.__main__:main'),
    'pythonsed': ('version', 'pythonsed-2.1.post0-py2.py3-none-any.whl', 'PythonSed.sed:main'),
    'ssort': ('missing', 'ssort-0.13.0-py3-none-any.whl', 'ssort._main:main'),
    'reorder-python-imports': ('missing', 'reorder_python_imports-3.14.0-py2.py3-none-any.whl', 'reorder_python_imports:main'),
}
CONTRACTS = {'version': '001-version-clis', 'missing': '001-pyupgrade'}


def fixture(tool, bad):
    version = TOOLS[tool][0] == 'version'
    names = [stem + ('.txt' if version else '.py') for stem in ('first', 'middle', 'last')]
    if version:
        old, new = b'Version 1.0.0\n', b'Version 2.0.0\n'
        args = ['-i', '--', 's/1[.]0[.]0/2.0.0/g']
    elif tool == 'ssort':
        old, new = b'second = first + 1\nfirst = 1\n', b'first = 1\nsecond = first + 1\n'
        args = []
    else:
        old, new = b'import sys\nimport os\n', b'import os\nimport sys\n'
        args = ['--exit-zero-even-if-changed']
    before = dict.fromkeys(names, old)
    if bad is not None:
        before[names[bad]] = b'Version 0.9.0\n' if version else None
    return names, before, args + names, new


def packages(site):
    lock = json.loads((HERE / 'lock.json').read_bytes())
    files = {p.name: p for p in (HERE / 'distributions').iterdir()}
    if files.keys() != lock.keys():
        raise ValueError('Archive inventory drift')
    for name, path in files.items():
        if hashlib.sha256(path.read_bytes()).hexdigest() != lock[name]:
            raise ValueError(name)
        with zipfile.ZipFile(path) as wheel:
            wheel.extractall(site)
