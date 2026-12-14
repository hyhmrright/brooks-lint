"""Replay only the two previously reviewed chi inventories."""
import json
from pathlib import Path
import sys

from equivalence_cases import EDITS, observe
from grammar_cases import EXTRA

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1] / 'evals/codex'
    project = json.loads((root / 'semantic94-projects.json').read_text())[0]
    entry = project['entry']
    edits = {entry: EDITS[entry] + EXTRA[entry]}
    print(json.dumps(observe(sys.argv[1], project, json.load(sys.stdin), edits)))
