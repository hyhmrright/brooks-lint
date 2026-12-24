refresh = """from requests_cache import CachedSession
from requests import Response
from requests.adapters import BaseAdapter
from urllib3 import HTTPResponse
from io import BytesIO
class Local(BaseAdapter):
    def __init__(self, ttl):
        self.items = iter([(b'A', 3600), (b'B', ttl), (b'C', 60)])

    def send(self, request, **kwargs):
        label, ttl = next(self.items)
        r = Response()
        r.request = request
        r.url = request.url
        r.status_code = 200
        r.raw = HTTPResponse(body=BytesIO(label), preload_content=False)
        r.headers['Cache-Control'] = f'max-age={ttl}'
        return r

for ttl in [-2, 60]:
    s = CachedSession(backend='memory', cache_control=True)
    s.mount('https://', Local(ttl))
    print([s.get('https://example.org/', force_refresh=x).content
           for x in (False, True, False)])"""

empty_file = """from requests_cache.backends.filesystem import FileDict
d = FileDict('store', serializer='pickle')
d._key2path('bad').write_bytes(b'')
print(d.get('bad', 'missing'))"""

bare = """from requests_cache.cache_keys import normalize_params
from requests_cache.policy.settings import DEFAULT_IGNORED_PARAMS
for fields in [(), DEFAULT_IGNORED_PARAMS]:
    print(normalize_params('api_key&x=1', fields))"""

callback = """from requests_cache import CachedSession
from requests import Request
def key(request, ignored_parameters, match_headers, serializer):
    return 'ok'
s = CachedSession(backend='memory', key_fn=key)
r = Request('GET', 'https://example.org/').prepare()
print(s.cache.create_key(r))"""

cases = {'F02': bare, 'F03': callback, 'F05': refresh, 'F07': empty_file}

overflow = """from requests_cache.policy.actions import CacheActions, CacheDirectives
for year in (2024, 9999):
    a = CacheActions()
    hdr = f'Fri, 31 Dec {year} 23:59:59 -0100'
    try:
        a._update_from_response_headers(CacheDirectives(max_age=60, expires=hdr))
        print(a.expire_after)
    except OverflowError:
        print('OverflowError')"""
cases['F09'] = overflow

blank = refresh.split('for ttl in')[0] + """
s = CachedSession(backend='memory', expire_after=60)
a = Local(10)
s.mount('https://', a)
try:
    s.get('https://example.org/', expire_after='')
    r = s.get('https://example.org/')
    print(r.content, r.from_cache, r.expires)
except Exception as e:
    print(type(e).__name__)"""
rows = """from prettytable import PrettyTable
class Rows:
    def __getitem__(self, index):
        return [[1], [2]][index]
t = PrettyTable(['x'])
try:
    t.add_rows(Rows())
except Exception as e:
    print(type(e).__name__)
print(t.rows)"""
cases.update(F08=blank, F11=rows)

sliced = """from prettytable import PrettyTable
t = PrettyTable(['A'])
t.add_row([1])
s = t[:]
s.field_names = ['B']
print(bool(t.get_html_string(format=True)))"""
reserved = """from prettytable import PrettyTable
t = PrettyTable(['base_align_value'])
t.field_names = ['B']
t.clear()
t.add_row([1])
print(t.rows)"""
cases['F12'] = sliced

tables = """from prettytable import from_html
wide = '<table><tr><th>A</th><th>B</th></tr></table>'
narrow = '<table><tr><th>C</th></tr><tr><td>1</td></tr></table>'
print(from_html(wide + narrow)[1].field_names)"""
cases['F13'] = tables

pattern = """from slugify import slugify
import re
class Once(str):
    n = 0
    def __bool__(self):
        self.n += 1
        return self.n == 1
class Source(str):
    __hash__ = str.__hash__
    def __eq__(self, x):
        return x == '' or super().__eq__(x)
for val in [Once('_'), re.compile(Source('_')), '_']:
    print(slugify('A+B_C', algorithm='modern', regex_pattern=val))"""
cases['F15'] = pattern

copy_cell = """from prettytable.prettytable import PrettyTable, ObservableDict
t = PrettyTable(['A'])
v = ObservableDict()
v.label = ['keep']
t.add_row([v])
print(t.copy().rows[0][0].label)"""
cases['F14'] = copy_cell

uppercase = """from slugify import slugify
from slugify.special import add_uppercase_char
rules = add_uppercase_char([('a', 'a'), ('b', 'bee'), ('B', 'custom')])
print(slugify('B', replacements=rules, lowercase=False))"""
cases['F18'] = uppercase

counts = """from slugify import CYRILLIC, GERMAN, GREEK, slugify
print(len(CYRILLIC), len(GERMAN), len(GREEK))
print(slugify('Ä Ö', replacements=GERMAN, allow_unicode=True))"""
cases['F18'] = counts + '\n' + uppercase
