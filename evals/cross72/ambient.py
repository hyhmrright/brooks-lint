"""Post-registration counterexample. Run only inside an offline sandbox."""
import json
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
kit = Path(__file__).resolve().parent
for key in json.loads((kit / 'oracle.json').read_text())[4:40]:
    row = []
    for side in ('base', 'current'):
        src = f"import sys,os;sys.path[:0]=['.',{str(root / 'dep')!r}]\n" + key['setup'] + """
assert 'zz' not in get('zz').supported_languages
original=names('zz')
os.environ['LANGUAGE']=lang
print((names('zz')!=original,dates('zz')==dates(lang),names('zz')==names(lang)))"""
        row.append(subprocess.check_output([sys.executable, '-ISB', '-c', src],
                   cwd=root / key['id'] / side, text=True, timeout=20).strip())
    print(key['id'], row, flush=True)
