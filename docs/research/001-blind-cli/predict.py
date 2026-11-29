"""Seal the frozen checker's source-only predictions before executing any CLI."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIN = '8b4dc4b8806baec9aeac780de3f4078f62096598'
CONTRACT = 'docs/research/logic-lens-001/contract.json'
# The published console-script modules, not wrappers written for this study.
SOURCES = {'tbump': 'tbump/cli.py', 'bumpver': 'bumpver/cli.py', 'pyupgrade': 'pyupgrade/_main.py'}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def packages(folder):
    lock = json.loads((HERE / 'dist-lock.json').read_text())
    for name, digest in lock.items():
        archive = HERE / 'distributions' / name
        if sha(archive.read_bytes()) != digest:
            raise ValueError(f'Distribution changed: {name}')
        if name.endswith('.whl'):
            with zipfile.ZipFile(archive) as wheel:
                wheel.extractall(folder)
        elif name == 'docopt-0.6.2.tar.gz':
            with tarfile.open(archive) as src:
                (folder / 'docopt.py').write_bytes(src.extractfile('docopt-0.6.2/docopt.py').read())
        else:
            raise ValueError(name)


def frozen(path):
    return subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT)


def predict(work, site):
    script_dir = 'skills/brooks-verify/scripts'
    folder = work / 'checker'
    folder.mkdir()
    scripts = subprocess.check_output(['git', 'ls-tree', '--name-only', PIN + ':' + script_dir], cwd=ROOT)
    for name in scripts.decode().splitlines():
        (folder / name).write_bytes(frozen(script_dir + '/' + name))
    spec = work / 'contract.json'
    spec.write_bytes(frozen(CONTRACT))
    rows = {}
    for tool, src in SOURCES.items():
        source = site / src
        run = subprocess.run([sys.executable, '-I', folder / 'verify_batch.py', source, spec],
                             capture_output=True, text=True, timeout=60, cwd=work)
        report = json.loads(run.stdout)
        if run.returncode != {'unverified': 2, 'verified': 0, 'counterexample': 1}[report['status']]:
            raise ValueError((tool, run))
        if report['status'] == 'unverified' and 'lean_certificate' in report:
            raise ValueError(report)
        if 'source' in report:
            report['source'] = src
        rows[tool] = dict(source=src, source_sha256=sha(source.read_bytes()), report=report)
    return dict(frozen_commit=PIN, contract_path=CONTRACT, contract_sha256=sha(spec.read_bytes()), samples=rows)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        packages(work / 'site')
        print(json.dumps(predict(work, work / 'site'), indent=2))
