reuse = """from cattrs import Converter, transform_error
c = Converter()
error = ValueError('bad')
def hook(x,t):
    if x == 'x':
        raise error
    return int(x)
c.register_structure_hook(int,hook)
for values in [('x','1'),('1','x')]:
    try:
        c.structure(values, tuple[int,int])
    except Exception as exc:
        print(transform_error(exc))"""

subclasses = """from attrs import define
from cattrs import BaseConverter
from cattrs.strategies import include_subclasses
@define
class Parent:
    pass
@define
class Child(Parent):
    x: int
c = BaseConverter()
include_subclasses(Parent, c, subclasses=(Child,))
print(c.structure({'x':1},Parent))"""
cases = {'N04': reuse, 'N05': subclasses}
