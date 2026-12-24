"""Render supplementary style checks only inside an external offline sandbox."""
import json
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
kit = Path(__file__).resolve().parent / 'supplement'
for key in json.loads((kit / 'oracle.json').read_text())[:15]:
    for side in ('base', 'current'):
        source = f"import sys;sys.path[:0]=['.',{str(root / 'dep')!r}]\n" + key['setup'] + """
from pygments import format
from pygments.token import Token as T
try:
 from pygments.styles.tomorrow_night_eighties import TomorrowNightEightiesStyle
 print('old-import')
except ImportError:
 pass
if name in styles:
 st=get_style_by_name(name)
 print(st.background_color,st.highlight_color)
 for t in [T, T.Text, T.Name, T.Text.Whitespace, T.Comment, T.Generic.Output, T.Generic.Heading]:
  item=st.style_for_token(t)
  if item['color'] and '#'+item['color'].lower()==st.highlight_color.lower() and not item['bgcolor']:
   print('same foreground and highlight',t)
 html=format([(T,'ROOT'),(T.Text,'TEXT'),(T.Name,'NAME'),(T.Comment,'NOTE')],
             HtmlFormatter(style=name,noclasses=True,hl_lines=[1]))
 print(html.replace('\\n',''))
"""
        result = subprocess.check_output([sys.executable, '-ISB', '-c', source],
                                         cwd=root / key['id'] / side, text=True, timeout=15)
        print(' '.join([key['id'], side, *result.split()]))
