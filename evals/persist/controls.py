"""Replay the eight preflight control checks in separate sandboxed processes."""
from pathlib import Path
import json
import sys

checks = [
"""for name in ('matches','search'):
 for flag in [re.I,0,re.M|re.I,0]:
  assert len(d.search(getattr(q.x,name)('a',flags=flag)))==bool(flag&re.I)""",
"""for a in 'ab':
 for b in 'ab':
  assert run(a,b)==[int(k=='a') for k in [a,b,a]]""",
"""d.table('other').insert({})
for _ in range(2):
 Table(d.storage,'t',persist_empty=True)
 assert len(d.table('other'))==1""",
"""assert c[1] is None
c[3]=0
assert 2 not in c and c[1] is None""",
"""b=bidict({1:2,3:4})
b.forceput(1,4)
assert dict(b.inverse)=={4:1}
assert run(n,n)==(1,True)""",
"""for v in [[],False,None,42,'a']:
 assert not run(v,{'a':1}) and run(v,{})""",
"""for v in ['a',{},[]]:assert not any(run(v))
assert run(2)==[False,False,True,True]""",
"""assert run('./x')[0] and not run('x')[0]"""
]

if not sys.flags.isolated or not sys.flags.dont_write_bytecode or not __debug__:
    raise SystemExit('Use python3.11 -ISB in an offline disposable sandbox.')
root = Path(sys.argv[1]).resolve()
case = sys.argv[2]
keys = json.loads(Path(__file__).with_name('oracle.json').read_text())
code = dict(zip((k['id'] for k in keys[4:12]), checks, strict=True))[case]
setup = next(k['setup'] for k in keys if k['id'] == case)
sys.path[:0] = [str(root / case / 'current'), str(root / 'dep')]
exec(setup + '\n' + code)
print(case, 'pass')
