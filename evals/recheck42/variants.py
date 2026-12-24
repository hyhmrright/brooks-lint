variants = {
    'R25': ('', None, """probe('["a."]') == {'a.': {}}"""),
    'R26': ('from datetime import time', "probe('x=10:00:00')['x']==time(10,0)", "probe('x = 10:00:00')['x']==time(10,0)"),
    'R28': ('', None, "probe(t.dumps({'x':str(Path('a'))}))['x']=='a'"),
    'R29': ("from datetime import timedelta\nx=probe('x=1979-05-27T07:32:00-05:30')['x']", "copy.deepcopy(x).utcoffset()==timedelta(hours=-5,minutes=-30)", "x.utcoffset()==timedelta(hours=-5,minutes=-30)"),
    'R30': ('', "'lowercase' in probe('TrUe').lower()", None),
    'R32': ('', "w.wcswidth('❤️',unicode_version='9.0.0')==2", "w.wcswidth('❤',unicode_version='9.0.0')==1"),
    'R33': ('', "probe('\\u2065')==0", "probe('\\u2064')==0"),
    'R34': ('', None, "w.width('界')==2"),
    'R36': ('from io import StringIO', None, "probe(StringIO('hello')) is False"),
}
variants.update({
    'R38': ('', None, 'not (flags(0) & re.I)'),
    'R40': ('', "d['c']==[1]", "j.decode(j.encode({'b':b,'json://x':a,'c':b},keys=True),keys=True)['c']==[1]"),
    'R41': ('from markovify.chain import BEGIN', "x.compile().chain.model[(BEGIN,BEGIN)]==[['One'],[1]]", "x.chain.model[(BEGIN,BEGIN)]=={'One':1}"),
    'R42': ('', "w.width('abcdefgh\\t')==16", None),
})
