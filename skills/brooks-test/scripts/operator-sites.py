"""Extract operator byte spans without importing the target."""
import ast
from bisect import bisect_left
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
commas = [pos for pos, token in tokens if token == ","]


def span(node):
    return [starts[node.lineno - 1] + node.col_offset,
            starts[node.end_lineno - 1] + node.end_col_offset]


def collect(node):
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)):
        return
    if sys.argv[2:] == ["effects"]:
        if isinstance(node, ast.Call):
            for keyword in node.keywords:
                if keyword.arg:
                    lo, hi = span(keyword)
                    # Skip commas inside the keyword value. Prefer its following
                    # separator, falling back to the preceding one for a final keyword.
                    following = bisect_left(commas, hi)
                    if following < len(commas) and commas[following] < span(node)[1]:
                        hi = commas[following] + 1
                    elif len(node.keywords) > 1 or node.args:
                        previous = bisect_left(commas, lo) - 1
                        if previous >= 0 and commas[previous] > span(node.func)[1]:
                            lo = commas[previous]
                    sites.append(dict(kind="drop", span=[lo, hi], parts=[]))
        for child in ast.iter_child_nodes(node):
            collect(child)
        return
    if isinstance(node, (ast.If, ast.IfExp)):
        sites.append(dict(kind="branch", span=span(node.test), parts=[]))
    if isinstance(node, ast.BoolOp) and len(node.values) == 2:
        sites.append(dict(kind="omit", span=span(node), parts=list(map(span, node.values))))
    if isinstance(node, ast.Call):
        if len(node.args) == 2 and not any(isinstance(a, ast.Starred) for a in node.args):
            sites.append(dict(kind="swap", span=span(node), parts=list(map(span, node.args))))
        if len(node.keywords) == 2 and all(k.arg for k in node.keywords):
            sites.append(dict(kind="swap", span=span(node), parts=[span(k.value) for k in node.keywords]))
    for child in ast.iter_child_nodes(node):
        collect(child)


if sys.argv[2:] in (["semantic"], ["effects"]):
    for statement in nodes[0].body:
        collect(statement)
    print(json.dumps(sites))
    sys.exit()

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
