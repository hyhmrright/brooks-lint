"""Build the local ssort repair with deterministic wheel metadata."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
BLIND = HERE.parent / '001-blind-cli'
sys.path.insert(0, str(BLIND))
from patched_wheel import build_patched_wheel

ORIGINAL = HERE.parent / '001-blind-next/distributions/ssort-0.13.0-py3-none-any.whl'


def build(output):
    build_patched_wheel(ORIGINAL, 'ssort/_main.py', HERE / 'staged.patch', output)
