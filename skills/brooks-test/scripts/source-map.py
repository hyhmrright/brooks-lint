"""Static Python decision and assertion sites. Never import the target module."""
import ast
import hashlib
import json
import sys
import tokenize
from collections import Counter


class Sites(ast.NodeVisitor):
    def __init__(self, path, source):
        self.path = path
        # AST columns index UTF-8 bytes. Index once for large modules.
        self.source = source.encode()
        self.starts = [0]
        for line in self.source.split(b"\n"):
            self.starts.append(self.starts[-1] + len(line) + 1)
        self.scope = []
        self.counts = Counter()
        self.rows = []

    def record(self, node, kind):
        # Syntax identity ignores line shifts and whitespace. A scope digest
        # must still change when either the implementation or its tests change.
        key = json.dumps([self.path, self.scope, kind, ast.dump(node)])
        self.counts[key] += 1
        identity = hashlib.sha256(f"{key}:{self.counts[key]}".encode()).hexdigest()
        start = self.starts[node.lineno - 1] + node.col_offset
        end = self.starts[node.end_lineno - 1] + node.end_col_offset
        self.rows.append(dict(id=identity, scope=".".join(self.scope) or "<module>",
                              line=node.lineno, end=node.end_lineno, kind=kind,
                              text=self.source[start:end].decode()))

    def visit_FunctionDef(self, node):
        self.scope.append(node.name)
        self.generic_visit(node)
        self.scope.pop()

    visit_AsyncFunctionDef = visit_ClassDef = visit_FunctionDef

    def generic_visit(self, node):
        if isinstance(node, (ast.If, ast.While, ast.IfExp, ast.Assert)):
            self.record(node.test, type(node).__name__)
        elif isinstance(node, (ast.For, ast.AsyncFor, ast.comprehension)):
            self.record(node.iter, "iterate")
            for condition in getattr(node, "ifs", ()):
                self.record(condition, "filter")
        elif isinstance(node, ast.ExceptHandler) and node.type:
            self.record(node.type, "catch")
        elif isinstance(node, (ast.Return, ast.Yield, ast.YieldFrom, ast.Raise,
                               ast.AugAssign, ast.Call, ast.Break, ast.Continue)):
            self.record(node, type(node).__name__)
        elif isinstance(node, ast.BoolOp):
            for value in node.values:
                self.record(value, type(node.op).__name__)
        super().generic_visit(node)


def extract(path, source):
    visitor = Sites(path, source)
    visitor.visit(ast.parse(source, filename=path))
    return dict(path=path, digest=hashlib.sha256(source.encode()).hexdigest(),
                sites=sorted(visitor.rows, key=lambda row: row["line"]))


if __name__ == "__main__":
    files = []
    if sys.argv[1:] == ["-"]:
        files = json.load(sys.stdin)
    else:
        for path in sys.argv[1:]:
            with tokenize.open(path) as stream:
                files.append(dict(path=path, content=stream.read()))
    if not files or len({f["path"] for f in files}) != len(files):
        raise SystemExit("Expected distinct Python source files or - for JSON input")
    print(json.dumps([extract(f["path"], f["content"]) for f in files]))
