"""Response-specific probes reduced to the archived fresh setup.

None compares the oracle expression to the observed current value.
"""
variants = {}
for arm in 'ABC':
    variants['R46'+arm] = ('push(True)==[1,2]', 'r=Row([])\nr.rpush(2)\nassert list(r)==[2]')
    variants['R47'+arm] = ('d.transpose()[:]==[(1,3),(2,4)]', 'Dataset().transpose() is None')
variants['R47B'] = (variants['R47A'][0],
                    "t=Dataset([1,2],[3,4],headers=['a','b']).transpose()\nassert (t.headers,t[:])==(['a',1,3],[('b',2,4)])")
variants['R48A'] = ("ok('a'*1024+',b')", "ok('a'*1023+',b')")
variants['R48B'] = ("ok('x'*1024+',b')", "ok('x'*1023+',b')")
variants['R48C'] = ("ok('a'*2047+',b') is True", "ok('a'*2048+',b') is False")
variants['R49A'] = ("render('').strip()", None)
variants['R50A'] = (None, r"load('a,b\nx,')==('x','')")
for n in range(53,73):
    for a in 'ABC':
        variants[f'R{n}{a}'] = ('supports(new)', "not supports('zz') and not supports('xx')")
for tag, language in {'R57A':'ar', 'R57B':'en_US', 'R59B':'en_GB', 'R60B':'so',
                      'R63A':'bn', 'R63B':'bn', 'R71B':'ar'}.items():
    variants[tag] = ('supports(new)', f"supports({language!r})")
