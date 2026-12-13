"""Suggest bounded literal edits for a Python function without importing it."""
import ast
import json
import sys


def changes(node, text):
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        if node.func.id == "sorted" and len(node.args) == 1 and not node.keywords:
            yield "omit-sort", text(node.args[0])
        if node.func.id == "map" and len(node.args) == 2 and text(node.args[0]) == "type":
            yield "omit-types", "()"
    if isinstance(node, ast.Subscript) and isinstance(node.ctx, ast.Load):
        index = text(node.slice)
        if index == ":-1":
            yield "fixed-prefix", text(node.value) + "[:2]"
        elif index == "-1":
            yield "first-for-last", text(node.value) + "[0]"
        elif isinstance(node.slice, ast.Constant) and isinstance(node.slice.value, str):
            yield "collapse-falsy", "(" + text(node) + " or None)"
    if isinstance(node, ast.Compare) and len(node.ops) == 1 and isinstance(node.ops[0], ast.Gt):
        yield "include-equality", text(node.left) + " >= " + text(node.comparators[0])


def generate(source, function):
    tree = ast.parse(source)
    matches = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == function]
    if len(matches) != 1:
        raise ValueError("Expected one top-level function")
    target = matches[0]
    lines = source.splitlines(keepends=True)

    def text(node):
        return ast.get_source_segment(source, node)

    for node in ast.walk(target):
        for rule, replacement in changes(node, text):
            before = text(node)
            if before == replacement:
                continue
            # AST offsets are UTF-8 byte offsets. Expand repeated expressions
            # backwards to the nearest unique context within the function.
            for start in range(node.lineno, target.lineno - 1, -1):
                prefix = "".join(lines[start - 1:node.lineno - 1])
                prefix += lines[node.lineno - 1].encode()[:node.col_offset].decode()
                needle = prefix + before
                if source.find(needle) != source.rfind(needle):
                    continue
                changed = prefix + replacement
                ast.parse(source.replace(needle, changed, 1))
                yield {"rule": rule, "line": node.lineno, "patch": [needle, changed]}
                break


if __name__ == "__main__":
    print(json.dumps(list(generate(sys.stdin.buffer.read().decode(), sys.argv[1]))))
