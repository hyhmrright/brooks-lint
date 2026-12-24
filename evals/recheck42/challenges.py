cases = {
    'R16': r"""
import frontmatter as f
import yaml
for value in ('hello\u00a0', 'a\x85b'):
    for options in ({}, {'Dumper': yaml.SafeDumper}):
        text = f.dumps(f.Post('body', title=value), **options)
        print(repr(text), repr(f.loads(text)['title']))
""",
}
cases['R21'] = """
import ast
from pyflakes.checker import Checker
class Count(Checker):
    calls = 0
    def deferFunction(self, *args, **kwargs):
        self.calls += 1
        return super().deferFunction(*args, **kwargs)
c = Count(ast.parse('from __future__ import annotations\\nf=lambda *a, **b:(a,b)'))
print(c.calls, c.messages)
"""
cases['R23'] = """
from wcwidth import center
print(center('hi', 5, '.'), center('hi', 6, '.'))
"""
cases['R02'] = """
import jsonpickle as j
a = memoryview(b'\\xff')
b = a.cast('b')
print(a == b, j.encode({a: 1, b: 2}, keys=True))
"""
cases['R23'] += r"""
from wcwidth import width
for mode in ('parse', 'strict'):
    print(width(center('\t', 9, control_codes=mode), control_codes=mode))
"""
