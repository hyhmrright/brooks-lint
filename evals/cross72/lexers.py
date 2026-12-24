"""Replay lexer challenges inside an isolated offline sandbox."""
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
for case, expression in {
    'R22': r"""get_lexer_for_mimetype('application/json-seq').get_tokens('\x1e{"a":1}\n')""",
    'R23': """get_lexer_by_name('hcl').get_tokens('source "amazon-ebs" "example" {}')""",
    'R24': """[type(get_lexer_for_filename('Makefile.pyi','CC = cc')).__name__]""",
    'R25': """get_lexer_by_name('lobas').get_tokens('Option Base 1')""",
    "R27": """get_lexer_for_filename("demo.cljc").get_tokens("#?(:clj 1 :cljs 2)")""",
    'R28': r"""[type(get_lexer_for_filename('demo.tpp',b'using namespace std;\n')).__name__]""",
}.items():
    for side in ('base', 'current'):
        script = f"""import sys
sys.path[:0]=['.',{str(root / 'dep')!r}]
from pygments.lexers import get_lexer_for_filename, get_lexer_by_name, get_lexer_for_mimetype
from pygments.util import ClassNotFound
try: print(list({expression}))
except (ClassNotFound, TypeError) as e: print(type(e).__name__)
"""
        output = subprocess.check_output([sys.executable, '-ISB', '-c', script],
                                          cwd=root / case / side, text=True, timeout=15)
        print(case, side, output.strip())
