"""Build the local reorder-python-imports repair with deterministic wheel metadata."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-cli'
sys.path.insert(0, str(BLIND))
from patched_wheel import build_patched_wheel

ORIGINAL = HERE.parent / '001-blind-next/distributions/reorder_python_imports-3.14.0-py2.py3-none-any.whl'


def build(output):
    build_patched_wheel(ORIGINAL, 'reorder_python_imports.py', HERE / 'staged.patch', output)
