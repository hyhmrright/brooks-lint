"""Replay the disputed named-bind claim offline in a sandbox."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(sys.argv[1]).resolve()
setup = json.loads(Path(__file__).with_name('oracle.json').read_text())[0]['setup']
setup = setup.split('@app.route')[0].replace(
    "TESTING=True", "TESTING=True,SESSION_SQLALCHEMY_BIND_KEY='alt',"
    "SQLALCHEMY_BINDS={'alt':'sqlite:///alt.db'}")
for side in ('base', 'current'):
    with tempfile.TemporaryDirectory(dir=root) as td:
        target = shutil.copytree(root / 'R01' / side, Path(td) / 'source')
        script = f"import sys;sys.path[:0]=['.',{str(root / 'dep')!r}]\n" + setup + """
import sqlite3
print(sqlite3.connect('alt.db').execute("select name from sqlite_master where type='table'").fetchall())
"""
        print(side, subprocess.check_output([sys.executable, '-ISB', '-c', script],
                                           cwd=target, text=True, timeout=10).strip())
