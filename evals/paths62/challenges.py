"""Additional checks prompted by the anonymous responses."""
checks = {
    'R03': """import asyncio
from databases import Database
async def main():
 db=Database('sqlite:///file:example.db?cache=shared',uri=True,iter_chunk_size=32)
 await db.connect()
 print(await db.fetch_val('SELECT 1'))
 await db.disconnect()
asyncio.run(main())""",
    'R04': """from platformdirs.unix import Unix
from unittest.mock import patch
from pathlib import Path
import os
os.environ.pop("HOME",None)
with patch('pwd.getpwuid',side_effect=KeyError):
 path=Unix(ensure_exists=True).user_documents_dir
 print(path,Path(path).is_dir())""",
}
for case, value in [('R05', b'/srv/docs\\\n\n'), ('R06', b'/srv/docs \\'),
                    ('R08', b'/mnt/Team\\ #1\n')]:
    checks[case] = f"""from platformdirs.unix import Unix
from pathlib import Path
import os
os.environ['XDG_CONFIG_HOME']=os.getcwd()
Path('user-dirs.dirs').write_bytes(b'XDG_DOCUMENTS_DIR='+{value!r})
print(repr(Unix().user_documents_dir))"""
checks['R11'] = """from platformdirs.macos import MacOS
import sys
sys.prefix='/usr'
class Custom(MacOS):
 @property
 def site_cache_dir(self):return '/srv/acme/cache'
print(list(Custom().iter_cache_dirs())[-1])"""
checks['R04b'] = """from platformdirs.unix import Unix
from unittest.mock import patch
from pathlib import Path
import os
os.environ.pop('HOME',None)
os.environ['XDG_CONFIG_HOME']=os.getcwd()
Path('user-dirs.dirs').mkdir()
with patch('pwd.getpwuid',side_effect=KeyError):
 print(Unix(ensure_exists=True).user_documents_dir)"""
common = """from platformdirs.unix import Unix
from pathlib import Path
import os
os.environ['XDG_CONFIG_HOME']=os.getcwd()
"""
checks['R13']=common+"""class Name(str):__contains__=None
print(Unix().place_config_file(Name('sub/app.toml')).name)"""
checks['R14']=common+"""class Name(str):
 def __bool__(self):return False
print(repr(Unix().place_config_file(Name('sub/bad\\x00.toml')).name))"""
checks['R15']=common+"""class AppDirs(Unix):_unique=True
os.environ['XDG_DATA_HOME']='/tmp/user-data'
print(next(AppDirs().iter_data_dirs()))"""
checks['R15b']=common+"""os.environ['XDG_DATA_DIRS']='/tmp/'+'/'*4096+'share:/tmp/share'
print([len(x) for x in Unix(multipath=True).site_data_dir.split(':')])"""
checks['R17']=common+"""from unittest.mock import patch
def create(path,**kw):
 if str(path).startswith('/var/cache/'):raise PermissionError('simulated root-only parent')
with patch.object(Path,'mkdir',create):
 print(Unix('app',ensure_exists=True).site_cache_dir)"""
checks['R19']="""from collections import deque
from rich.pretty import pretty_repr
class Hidden(deque):
 maxlen=property(lambda self:1/0)
 def __repr__(self):return "Queue()"
print(pretty_repr(Hidden([1],2)))"""
checks['R20']="""from array import array
from rich.pretty import pretty_repr
class Once(array):
 @property
 def typecode(self):
  if hasattr(self,'seen'):raise RuntimeError('second')
  self.seen=True
  return super().typecode
print(pretty_repr(Once('i',[1])))"""
checks['R21']="""from dataclasses import dataclass
from rich.pretty import pretty_repr
remaining=None
class Meta(type):
 def __getattribute__(cls,key):
  global remaining
  if key=='__name__' and remaining is not None:
   if remaining==0:raise RuntimeError('second')
   remaining-=1
  return super().__getattribute__(key)
@dataclass
class Example(metaclass=Meta):
 value:int=1
v=Example()
remaining=1
print(pretty_repr(v))"""
checks['R22']="""from rich.pretty import pretty_repr
class Bad:
 __class__=property(lambda self:1/0)
 def __repr__(self):return 'ok'
print(pretty_repr(Bad()))"""
checks['R23']="""from rich.text import Text
from enum import StrEnum
class Label(StrEnum):
 translate="Translate"
print(Text().append_tokens([(Label.translate,'red')]).plain)"""
checks['R22b']="""from collections import namedtuple
from rich.pretty import pretty_repr
N=namedtuple("N","x")
class Box:
 def __rich_repr__(self):yield self.parent
b=Box()
b.parent=N(b)
print(pretty_repr(b.parent).startswith('N('))"""
checks['R25']="""from rich.text import Text
from rich.console import Console
print(repr(Text('x').wrap(Console(),5,justify='right',overflow='ignore')[0].plain))"""
checks['R26']="""from collections import defaultdict
from functools import partial
from rich.pretty import pretty_repr
print(pretty_repr(defaultdict(partial(list,['nested'])),max_depth=0))"""
checks['R27']="""import httpx as h
u=h.Request('GET','https://example.org/search',params={'q':'a/b:c'}).url
print(u.raw_path,u.params['q'],u==h.URL('https://example.org/search?q=a/b:c'))"""
checks['R28']="""from httpx import QueryParams
serialized=str(QueryParams({'q':'%2F'}))
print(serialized,QueryParams(serialized)['q'])"""
checks['R29']="""from httpx import URL
u=URL('https://example.org/?q=a%2Fb/c')
print(u.raw_path,u.params['q'])"""
checks['R30']="""import httpx
class S(str):
 def find(self,*args):raise RuntimeError('find')
print(httpx.URL(S('/a\\n')))"""
checks['R27b']="""import httpx
for n in [21844,21845]:
 print(len(httpx.Request('GET','https://example.com/',params={'q':'/'*n}).url.query))"""
checks['R34']="""from httpx import Response
r=Response(200,content=b'{"name":"\\xe9"}',headers={'content-type':'application/json; charset=utf-8'})
print(ascii(r.json()))
r.encoding='latin-1'
print(ascii(''.join(r.iter_text())))"""
checks['R35']="""from httpx import Response
for v in [b'',b'x',b'\\xc3',b'\\r']:
 print(ascii(list(Response(200,content=v).iter_text())),ascii(list(Response(200,content=v).iter_lines())))"""
checks['R51']=common+"""os.environ['XDG_DOCUMENTS_DIR']='/override'
Path('user-dirs.dirs').write_text('XDG_DOCUMENTS_DIR="/ok"')
print(Unix().user_documents_dir)"""
