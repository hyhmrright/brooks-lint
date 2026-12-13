"""Plan candidate outcome changes without importing or running target code."""
import ast
import hashlib
import json
import sys


def digest(data):
    return hashlib.sha256(data).hexdigest()


def plan(data, entry, rotate=False):
    tree = ast.parse(data.decode("utf-8"))
    function, = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == entry]
    lines = [0]
    for line in data.split(b"\n"):
        lines.append(lines[-1] + len(line) + 1)
    rows = []

    def add(node, promise, public, hidden, alternate, anchor=None):
        start = lines[node.lineno - 1] + node.col_offset
        end = lines[node.end_lineno - 1] + node.end_col_offset
        edits = {}
        variants = dict(public=public, hidden=hidden)
        if rotate:
            variants["alternate"] = alternate
        for family, replacement in variants.items():
            changed = data[:start] + replacement.encode() + data[end:]
            ast.parse(changed.decode())
            edits[family] = dict(replacement=replacement, mutation=digest(changed))
        rows.append(dict(line=node.lineno, start=start, end=end, promise=promise, edits=edits))

        if rotate:
            site = anchor or node
            rows[-1]["decision"] = [lines[site.lineno - 1] + site.col_offset,
                                    lines[site.end_lineno - 1] + site.end_col_offset]

    class Visitor(ast.NodeVisitor):
        def visit_If(self, node):
            test = node.test
            if isinstance(test, ast.BoolOp) and isinstance(test.op, ast.And) and len(test.values) == 2:
                add(test, "Apply both requirements for " + ast.unparse(test),
                    "False", "(" + ast.unparse(test.values[0]) + ")", ast.unparse(test.values[1]))
            elif isinstance(test, ast.Name):
                add(test, "Select the correct outcome for " + test.id, "False", "True", "not " + test.id)
            elif isinstance(test, ast.Compare) and len(test.ops) == 1 and isinstance(test.ops[0], ast.Lt):
                add(test, "Respect the strict boundary of " + ast.unparse(test), "False",
                    f"({ast.unparse(test.left)}) <= ({ast.unparse(test.comparators[0])})", "True")
            self.generic_visit(node)

        visit_IfExp = visit_If

        def visit_Call(self, node):
            if isinstance(node.func, ast.Attribute) and not node.keywords:
                method = node.func.attr
                receiver = "(" + ast.unparse(node.func.value) + ")"
                if method == "lower" and not node.args:
                    add(node, "Lowercase the entire value", receiver, receiver + ".capitalize()", receiver + ".casefold()")
                if method == "replace" and len(node.args) == 2 and all(
                        isinstance(a, ast.Constant) and isinstance(a.value, str) for a in node.args):
                    a, b = (x.value for x in node.args)
                    add(node, f"Replace every {a!r} with {b!r}", receiver,
                        f"{receiver}.replace({a!r}, {b!r}, 1)", f"{receiver}.replace({a!r}, {b!r}, 2)")
                if method in ("encode", "decode") and len(node.args) == 2 and isinstance(
                        node.args[1], ast.Constant) and node.args[1].value in ("replace", "surrogateescape"):
                    # A direct encode/decode chain is one candidate display path.
                    # Keep separate byte spans and observable failures within it.
                    inner = node.func.value
                    anchor = node
                    if (method == "decode" and isinstance(inner, ast.Call)
                            and isinstance(inner.func, ast.Attribute) and inner.func.attr == "encode"
                            and len(inner.args) == 2 and not inner.keywords
                            and isinstance(inner.args[1], ast.Constant) and inner.args[1].value == "surrogateescape"
                            and ast.dump(inner.args[0]) == ast.dump(node.args[0])):
                        anchor = inner
                    add(node.args[1], f"Preserve {method} error policy {node.args[1].value}",
                        "'strict'", "'ignore'", "'backslashreplace'", anchor)
            self.generic_visit(node)

        # Skipping a loop update can prevent termination. Keep nested scopes out.
        def skip(self, node):
            pass

        visit_FunctionDef = visit_AsyncFunctionDef = visit_ClassDef = visit_Lambda = skip
        visit_While = visit_For = visit_AsyncFor = skip

    visitor = Visitor()
    for stmt in function.body:
        visitor.visit(stmt)
    rows.sort(key=lambda r: (r["start"], r["end"]))
    return dict(source=digest(data), entry=entry, rows=rows)


if __name__ == "__main__":
    print(json.dumps(plan(sys.stdin.buffer.read(), sys.argv[1], sys.argv[2:] == ["--rotate"])))
