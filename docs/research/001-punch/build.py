"""Rebuild the local staged Punch source release from the original sdist and patch."""
import binascii
import io
from pathlib import Path
import struct
import subprocess
import tarfile
import tempfile

HERE = Path(__file__).resolve().parent
ORIGINAL = HERE.parent / '001-blind-four/distributions/punch.py-2.0.0.tar.gz'
PREFIX = 'punch.py-2.0.0/'
MODULES = ('punch/cli.py', 'punch/file_updater.py')


def build(output):
    # Write a canonical regular-file tar in source order, keeping every original file.
    with tempfile.TemporaryDirectory() as tmp, tarfile.open(ORIGINAL) as source:
        work = Path(tmp)
        (work / 'punch').mkdir()
        for name in MODULES:
            (work / name).write_bytes(source.extractfile(PREFIX + name).read())
        subprocess.run(['git', 'apply', '--no-index', HERE / 'staged.patch'], cwd=work, check=True)
        tar = io.BytesIO()
        with tarfile.open(mode='w', fileobj=tar, format=tarfile.USTAR_FORMAT) as out:
            for member in source.getmembers():
                if member.isdir():
                    continue
                if not member.isfile():
                    raise ValueError(member.name)
                name = member.name.removeprefix(PREFIX)
                data = (work / name).read_bytes() if name in MODULES else source.extractfile(member).read()
                info = tarfile.TarInfo(member.name)
                info.size, info.mode = len(data), member.mode
                out.addfile(info, io.BytesIO(data))

        # Fixed RFC 1952 header and RFC 1951 stored blocks. System zlib versions
        # can split even level-zero streams differently, changing the source ID.
        payload = tar.getvalue()
        with output.open('xb') as dest:
            dest.write(bytes.fromhex('1f8b08000000000000ff'))
            for start in range(0, len(payload), 65535):
                block = payload[start:start + 65535]
                final = start + len(block) == len(payload)
                dest.write(struct.pack('<BHH', final, len(block), 65535 - len(block)))
                dest.write(block)
            dest.write(struct.pack('<II', binascii.crc32(payload), len(payload)))
