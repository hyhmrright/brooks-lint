"""Build the pinned local repair from the original wheel and one source patch."""
import base64
import hashlib
from pathlib import Path
import subprocess
import tempfile
import zipfile


def record_line(module, data):
    digest = base64.urlsafe_b64encode(hashlib.sha256(data).digest()).rstrip(b'=').decode()
    return f'{module},sha256={digest},{len(data)}\n'.encode()


def build_patched_wheel(original, module, patch, output):
    if output.resolve() == original.resolve():
        raise ValueError('Use a separate output directory')
    with zipfile.ZipFile(original) as source, tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / module
        path.parent.mkdir(parents=True, exist_ok=True)
        old = source.read(module)
        path.write_bytes(old)
        subprocess.run(['git', 'apply', '--no-index', patch], cwd=tmp, check=True)
        fixed = path.read_bytes()
        record_path, = [name for name in source.namelist() if name.endswith('.dist-info/RECORD')]
        record = source.read(record_path)
        if record.count(record_line(module, old)) != 1:
            raise ValueError('Original wheel record differs')
        changes = {module: fixed, record_path: record.replace(record_line(module, old), record_line(module, fixed))}
        # Stored entries and fixed metadata make the artifact independent of zlib and local time.
        with zipfile.ZipFile(output, 'x') as out:
            for name in source.namelist():
                out.writestr(zipfile.ZipInfo(name), changes[name] if name in changes else source.read(name))
