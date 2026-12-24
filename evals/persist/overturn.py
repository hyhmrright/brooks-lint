"""Post-freeze witnesses. Run separately per revision in the replay sandbox."""
from pathlib import Path
import re
import sys

if not sys.flags.isolated or not sys.flags.dont_write_bytecode or not __debug__:
    raise SystemExit('Use python3.11 -ISB in an offline disposable sandbox.')
root = Path(sys.argv[1]).resolve()
side = sys.argv[2]
if side not in ('base', 'current'):
    raise ValueError(side)
case = sys.argv[3]
checks = {
    'P08': """
from tinydb.utils import LRUCache
class Upper(LRUCache):
    def get(self, key, default=None):
        return super().get(key, default).upper()
cache = Upper()
cache['k'] = 'v'
assert cache.get('k') == 'V'
assert cache['k'] == cache.pop('k') == ('v' if current else 'V')
""",
    'P09': """
from collections import UserDict
from bidict import bidict, KeyAndValueDuplicationError
class Copy(UserDict):
    def __getitem__(self, key):
        return tuple(list(super().__getitem__(key)))
class B(bidict):
    _fwdm_cls = Copy
b = B([(1, (2,))])
try:
    b.put(1, (2,))
except KeyAndValueDuplicationError:
    assert current
else:
    assert not current
b.forceput(1, (2,))
assert len(b) == len(b.inverse) == int(not current)
""",
    'P10': """
from tinydb import where
class Falsy(dict):
    def __bool__(self):
        return False
assert where('x').fragment(Falsy(a=1))({'x': []}) == current
""",
    'P11': """
from tinydb import TinyDB, where
from tinydb.storages import MemoryStorage
from decimal import Decimal, FloatOperation, localcontext
db = TinyDB(storage=MemoryStorage)
db.insert({'x': 1})
try:
    assert db.search(where('x') < (2+0j)) == []
except TypeError:
    assert not current
assert len(db.search(where('x') < 2)) == int(not current)
db = TinyDB(storage=MemoryStorage)
db.insert({'x': Decimal(1)})
with localcontext() as ctx:
    ctx.traps[FloatOperation] = True
    try:
        db.remove(~(where('x') < 2.0))
    except FloatOperation:
        assert not current
assert len(db) == int(not current)
""",
}
if case not in {*checks, 'P05'}:
    raise ValueError(case)
sys.path[:0] = [str(root / case / side), str(root / 'dep')]
if case in checks:
    current = side == 'current'
    exec(checks[case])
    print(case, side, 'confirmed')
    sys.exit()

from tinydb import Query, TinyDB
from tinydb.storages import MemoryStorage


class Flags(int):
    __hash__ = int.__hash__

    def __eq__(self, other):
        if isinstance(other, Flags):
            raise RuntimeError('flag comparison')
        return super().__eq__(other)


for method in ('matches', 'search'):
    for cls in (int, Flags):
        table = TinyDB(storage=MemoryStorage)
        table.insert({'x': 'A'})
        for index in range(2):
            predicate = getattr(Query().x, method)('A', cls(0))
            re.purge()
            assert predicate({'x': 'A'})
            try:
                assert len(table.search(predicate)) == 1
            except RuntimeError as exc:
                assert str(exc) == 'flag comparison'
                assert side == 'current' and cls is Flags and index == 1
                print(method, cls.__name__, 'second lookup raises')
                break
        else:
            assert side == 'base' or cls is int
            print(method, cls.__name__, 'ok')
