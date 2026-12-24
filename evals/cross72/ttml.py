"""Check the other changed parser path inside an offline sandbox."""
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
code = """
import sys
sys.path.insert(0,'.')
from pysubs2 import SSAFile
for text in ('10&#160;<span>kg</span>', '10&#160;kg', 'A  B', 'A <span> B</span>'):
    xml = f'<tt xmlns="http://www.w3.org/ns/ttml"><body><div><p xml:space="preserve" end="1s">{text}</p></div></body></tt>'
    print(ascii(SSAFile.from_string(xml,format_='ttml')[0].text))
"""
for side in ('base', 'current'):
    print(side, subprocess.check_output([sys.executable, '-ISB', '-c', code],
          cwd=root / 'R44' / side, text=True, timeout=15).splitlines())
