"""Extract operator byte spans without importing the target."""
import ast
import io
import json
import sys
import tokenize

data = sys.stdin.buffer.read()
source = data.decode("utf-8")
lines = source.splitlines(keepends=True)
starts = [0]
for line in lines:
    starts.append(starts[-1] + len(line.encode()))


def offset(point):
    line, column = point
    return starts[line - 1] + len(lines[line - 1][:column].encode())


tokens = [(offset(t.start), t.string) for t in tokenize.generate_tokens(io.StringIO(source).readline)
          if t.type == tokenize.OP or t.string in ("and", "or")]
nodes = [node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef)
         and node.name == sys.argv[1]]
if len(nodes) != 1:
    raise ValueError("Expected one top-level function")

sites = []
for node in ast.walk(nodes[0]):
    if isinstance(node, ast.BinOp):
        operands = [node.left, node.right]
    elif isinstance(node, ast.Compare):
        operands = [node.left, *node.comparators]
    elif isinstance(node, ast.BoolOp):
        operands = node.values
    else:
        continue
    for left, right in zip(operands, operands[1:]):
        lo = starts[left.end_lineno - 1] + left.end_col_offset
        hi = starts[right.lineno - 1] + right.col_offset
        for start, op in tokens:
            if lo <= start < hi and op not in ("(", ")"):
                sites.append(dict(start=start, op=op))
print(json.dumps(sites))
