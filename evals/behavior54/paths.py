"""Trace production calls for one frozen current-side storage witness."""
from pathlib import Path
import runpy
import sys

kit = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
case = sys.argv[2]
required = {
    'R01': ['sqlite.SQLiteCache.write', 'base.CacheBackend.has_url',
            'sqlite.SQLiteCache.contains', 'base.CacheBackend.get_response',
            'filesystem.FileCache.read'],
    'R02': ['sqlite.SQLiteCache.write', 'filesystem.FileCache.keys',
            'base.CacheBackend.clear', 'filesystem.FileCache.clear',
            'sqlite.SQLiteCache.clear'],
    'R03': ['sqlite.SQLiteCache.bulk_commit', 'sqlite.SQLiteCache.write',
            'sqlite.SQLiteCache.close', 'base.CacheBackend.has_url',
            'sqlite.SQLiteCache.contains'],
}[case]
folder = root / case / 'current' / 'aiohttp_client_cache' / 'backends'
seen = []


def trace(frame, event, arg):
    if event != 'call':
        return
    code = frame.f_code
    if not code.co_filename.startswith(str(folder) + '/'):
        return
    name = Path(code.co_filename).stem + '.' + code.co_qualname
    if name in required:
        seen.append(name)


sys.argv[3:] = ['current', '0']
sys.setprofile(trace)
try:
    runpy.run_path(str(kit / 'replay.py'))
finally:
    sys.setprofile(None)
calls = iter(seen)
for name in required:
    if name not in calls:
        raise ValueError((name, seen))
print(case, ' -> '.join(required))
