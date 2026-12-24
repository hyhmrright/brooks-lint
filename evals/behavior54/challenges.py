"""Post hoc checks. Use fresh externally isolated working directories."""
from pathlib import Path
import sys

checks = {
    'S15': """import arrow
print(arrow.get(2024,1,1).dehumanize('il 2 gün sonra',locale='az'))""",
    'S16': """import arrow
print(arrow.get(2024,1,1).dehumanize('om en månad 2 dagar',locale='nn'))""",
    'S13b': """import arrow
class Derived(arrow.Arrow):
    def __init__(self, year, month, day, *, normalize_whitespace):
        super().__init__(year, month, day)
        print(normalize_whitespace)
arrow.ArrowFactory(Derived).get(2020,1,2,normalize_whitespace=True)""",
    'S11': """from decimal import Decimal
import arrow
print([arrow.get(Decimal(x)) for x in ('9007199254740992','9007199254740993')])""",
    'S12': """import arrow
print(arrow.get('2021-W53-1'))""",
    'S13': """import arrow
print(arrow.get('2024 03  07',['YYYY DD  MM','YYYY MM DD'],normalize_whitespace=True))""",
    'S07': """from yarl import URL
print(URL('file:///base').join(URL('///a/../b')))""",
    'S08': """from yarl import URL
u=URL('sc:/old',mode='rfc')
print(u.with_path('.'),u.with_path('/.'))""",
    'S09': """from yarl import URL
print(URL(URL('file://@h/p',encoded=True,mode='rfc'),mode='whatwg'))""",
    'R28': """from yarl import URL
class FalseString(str):
    def __bool__(self):
        return False
print(URL('/a.txt').with_suffix(FalseString('.')))""",
    'R29': """from yarl import URL
class PathString(str):
    def __repr__(self):
        return "'other'"
print(repr(URL.build(path=PathString('actual'), encoded=True)))""",
    'R30': """import markdown
from markdown.extensions.md_in_html import MarkdownInHtmlExtension
html = '''<!doctype html>
<html lang="en">
<head><title>Example</title></head>
<body markdown="1">

**Hello**

</body>
</html>'''
print(markdown.markdown(html, extensions=[MarkdownInHtmlExtension()]))""",
    'S05': """from yarl import URL
print(URL('https://user:[x:y]@/'))""",
    'S06': """from yarl import URL
print(URL('http://u:[x:y]@[::1]:8080/'))""",
    'R24': """import arrow
print(arrow.Arrow(9999,1,1).format(arrow.FORMAT_RFC3339_STRICT, locale='th'))""",
    'R25': """import arrow
t = arrow.Arrow(2024,1,1,12)
print(t.floor('hour',bounds='()'),t.ceil('hour',count=0))""",
    'R26': """import arrow
class Derived(arrow.Arrow):
    def shift(self, **kwargs):
        if set(kwargs) - {'hours', 'microseconds'}:
            raise ValueError('unrecognized unit')
        return super().shift(**kwargs)
print(Derived(2024,1,1).span('hour'))""",
    'S01': """from yarl import URL
print(URL('https://h/a ',mode='rfc').raw_path)""",
    'S02': """from yarl import URL
print(URL('sc://[V1.node]/',encoded=True,mode='whatwg'))""",
    'S04': """from yarl import URL
for scheme in ('http','HTTP'):
    try:
        print(URL.build(scheme=scheme,authority='user@:8080',mode='rfc'))
    except ValueError:
        print('rejected')""",
}

if __name__ == '__main__':
    root = Path(sys.argv[1]).resolve()
    identifier, side = sys.argv[2:]
    if not sys.flags.isolated or not sys.flags.dont_write_bytecode:
        raise SystemExit('Use an isolated interpreter with bytecode disabled.')
    sys.path[:0] = [str(root / ('R' + identifier[1:3]) / side), str(root / 'dep')]
    try:
        exec(checks[identifier])
    except Exception as exc:
        print(type(exc).__name__)
