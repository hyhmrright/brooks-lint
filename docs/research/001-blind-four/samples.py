"""Fixed corpus, invocations and fully specified initial data. No CLI imports."""
from pathlib import Path
import hashlib
import json
import platform
import tarfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = 'baf0ab271014b6445c875040d8609de41e0f3b58'
TOOLS = {
    'punch': ('version', 'punch.py-2.0.0.tar.gz', 'punch.cli:main'),
    'rpl': ('version', 'rpl-1.18.1-py3-none-any.whl', 'rpl:main'),
    'isort': ('missing', 'isort-5.13.2-py3-none-any.whl', 'isort.main:main'),
    'autoflake': ('missing', 'autoflake-2.3.1-py3-none-any.whl', 'autoflake:main'),
}
CONTRACTS = {'version': '001-version-clis', 'missing': '001-pyupgrade'}


def fixture(tool, bad):
    version = TOOLS[tool][0] == 'version'
    targets = [n + ('.txt' if version else '.py') for n in ('first', 'middle', 'last')]
    contents = b'Version 1.0.0\n' if version else (
        b'import sys\nimport os\n' if tool == 'isort' else b'import os\n\nprint(1)\n')
    before = dict.fromkeys(targets, contents)
    if bad is not None:
        before[targets[bad]] = b'Version 0.9.0\n' if version else None
    if tool == 'punch':
        before['punch_version.py'] = b'major = 1\nminor = 0\npatch = 0\n'
        before['punch_config.py'] = ("__config_version__ = 1\n"
            "GLOBALS = {'serializer': '{{major}}.{{minor}}.{{patch}}'}\n"
            f"FILES = {targets!r}\nVERSION = ['major', 'minor', 'patch']\n").encode()
        args = ['--part', 'major']
    elif tool == 'rpl':
        args = ['--encoding', 'UTF-8', '--fixed-strings', '1.0.0', '2.0.0', *targets]
    elif tool == 'isort':
        args = targets
    else:
        args = ['--in-place', *targets]
    return targets, before, args


def packages(site):
    system = (platform.system(), platform.machine())
    tags = {('Darwin', 'arm64'): 'macosx', ('Linux', 'x86_64'): 'manylinux'}
    if system not in tags:
        raise ValueError(f'No pinned binary dependency set for {system}')
    for name, digest in json.loads((HERE / 'lock.json').read_text()).items():
        blob = HERE / 'distributions' / name
        if hashlib.sha256(blob.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Archive digest mismatch: {name}')
        if name.endswith('.whl'):
            if '-cp311-' in name and tags[system] not in name:
                continue
            with zipfile.ZipFile(blob) as wheel:
                wheel.extractall(site)
        else:
            with tarfile.open(blob) as archive:
                for member in archive:
                    path = Path(member.name).relative_to('punch.py-2.0.0')
                    if member.isfile() and path.parts[0] == 'punch' and path.suffix == '.py':
                        target = site / path
                        target.parent.mkdir(parents=True, exist_ok=True)
                        target.write_bytes(archive.extractfile(member).read())
