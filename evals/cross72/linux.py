"""Replay the Review controls in an isolated Linux container."""
from pathlib import Path
import json, subprocess, sys
cases,keys=[json.loads(Path('kit',f'{n}.json').read_text()) for n in ('cases','oracle')]
for case,key in zip(cases[4:44],keys[4:44]):
 results=[]
 for side in ('base','current'):
  row=[]
  for field in ('witness','control'):
   setup="import sys;sys.path[:0]=['.', '/data/dep']\n"+key['setup']
   code=setup+'\nprint(repr('+key[field]+'))'
   row.append(subprocess.check_output([sys.executable,'-ISB','-c',code],cwd=Path(case['id'],side),text=True,timeout=20).strip())
  results.append(row)
 print(case['id'],results,flush=True)
