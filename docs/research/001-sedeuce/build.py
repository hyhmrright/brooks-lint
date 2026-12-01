"""Build the local sedeuce repair with deterministic wheel metadata."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-cli'
sys.path.insert(0, str(BLIND))
from patched_wheel import build_patched_wheel

ORIGINAL = HERE.parent / '001-blind-next/distributions/sedeuce-0.1.1-py3-none-any.whl'


def build(output):
    build_patched_wheel(ORIGINAL, 'sedeuce/sed.py', HERE / 'staged.patch', output)
