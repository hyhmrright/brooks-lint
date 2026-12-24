"""Compare executable ASTs for every negative control in the exported tree."""
import ast
from pathlib import Path
import sys


def normalized(folder):
    result = {}
    for path in folder.rglob('*.py'):
        tree = ast.parse(path.read_bytes())
        for node in ast.walk(tree):
            if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
                if ast.get_docstring(node) is not None:
                    node.body.pop(0)
        result[path.relative_to(folder)] = ast.dump(tree)
    return result


for number in range(5, 29):
    case = Path(sys.argv[1]) / f'R{number:02}'
    before = normalized(case / 'base')
    if not before or before != normalized(case / 'current'):
        raise ValueError(case)
print('24 matching executable trees')
