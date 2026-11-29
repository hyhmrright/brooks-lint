"""Build the local pyupgrade repair with deterministic wheel metadata."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-cli'
sys.path.insert(0, str(BLIND))
from patched_wheel import build_patched_wheel

ORIGINAL = BLIND / 'distributions/pyupgrade-3.19.1-py2.py3-none-any.whl'


def build(output):
    build_patched_wheel(ORIGINAL, 'pyupgrade/_main.py', HERE / 'staged.patch', output)
