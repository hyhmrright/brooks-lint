"""Build the pinned local repair from the original wheel and one source patch."""
import base64
import hashlib
from pathlib import Path
import subprocess
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ORIGINAL = HERE.parent / '001-blind-cli/distributions/bumpver-2024.1130-py2.py3-none-any.whl'
MODULE = 'bumpver/v2rewrite.py'
RECORD = 'bumpver-2024.1130.dist-info/RECORD'


def record_line(data):
    digest = base64.urlsafe_b64encode(hashlib.sha256(data).digest()).rstrip(b'=').decode()
    return f'{MODULE},sha256={digest},{len(data)}\n'.encode()


def build(output):
    if output.resolve() == ORIGINAL.resolve():
        raise ValueError('Use a separate output directory')
    with zipfile.ZipFile(ORIGINAL) as source, tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / MODULE
        path.parent.mkdir()
        old = source.read(MODULE)
        path.write_bytes(old)
        subprocess.run(['git', 'apply', '--no-index', HERE / 'staged.patch'], cwd=tmp, check=True)
        fixed = path.read_bytes()
        record = source.read(RECORD)
        if record.count(record_line(old)) != 1:
            raise ValueError('Original wheel record differs')
        changes = {MODULE: fixed, RECORD: record.replace(record_line(old), record_line(fixed))}
        # Stored entries and fixed metadata make the artifact independent of zlib and local time.
        with zipfile.ZipFile(output, 'x') as out:
            for name in source.namelist():
                out.writestr(zipfile.ZipInfo(name), changes[name] if name in changes else source.read(name))
