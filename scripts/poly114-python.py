"""Check a closed expression vocabulary against two pinned Python declarations."""
import __future__
import ast
import json
import re
import sys
from types import SimpleNamespace
from typing import Any


def kind(node, params):
    if isinstance(node, ast.Constant):
        return type(node.value)
    if isinstance(node, ast.Name):
        return params.get(node.id)
    if isinstance(node, ast.Compare):
        return bool
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Attribute):
            if kind(node.func.value, params) is str and node.func.attr in {"strip", "lstrip", "rstrip"}:
                return str
        if isinstance(node.func, ast.Name):
            if node.func.id == "abs":
                return kind(node.args[0], params)
            return {"int": int, "float": float, "str": str, "bool": bool, "len": int}.get(node.func.id)
    if isinstance(node, ast.BoolOp):
        choices = {kind(child, params) for child in node.values}
        if len(choices) == 1:
            return choices.pop()
    return None


def main():
    source, test, entry, rules, inputs = json.load(sys.stdin)
    module = ast.parse(source)
    fn, = (x for x in module.body if isinstance(x, ast.FunctionDef) and x.name == entry)
    params = {a.arg: str for a in fn.args.args if ast.unparse(a.annotation) == "str"}
    result_type = {"bool": bool, "int": int}[ast.unparse(fn.returns)]
    namespace = {"Any": Any, "re": re}
    if entry == "_plain_int":
        table, = (x for x in module.body if isinstance(x, ast.Assign)
                  and ast.unparse(x.targets[0]) == "_plain_int_re")
        exec(compile(ast.Module([table], []), "table", "exec"), namespace)
        test_fn, = (x for x in ast.parse(test).body if getattr(x, "name", "") == "test_plain_int")
        cases = ast.literal_eval(test_fn.decorator_list[0].args[1])
        assert len(cases) == 13
    else:
        test_fn, = (x for x in ast.walk(ast.parse(test)) if getattr(x, "name", "") == "test_is_timestamp")
        assert sum(isinstance(x, ast.Assert) for x in ast.walk(test_fn)) == 8
        exec(compile(ast.Module([test_fn], []), "test", "exec"), namespace)

    def run(text):
        target, = (x for x in ast.parse(text).body if getattr(x, "name", "") == entry)
        exec(compile(ast.Module([target], []), "target", "exec",
                     flags=__future__.annotations.compiler_flag), namespace)
        func = namespace[entry]

        def value(args):
            try:
                out = func(*args)
            except ValueError:
                if entry != "_plain_int":
                    raise
                return "ValueError"
            assert type(out) is result_type
            return out

        if entry == "_plain_int":
            checks = [value([x, b]) == ("ValueError" if y is None else y) for x, b, y in cases]
            caught = not all(checks)
        else:
            namespace.update(time=SimpleNamespace(time=lambda: 1700000000.5),
                             util=SimpleNamespace(is_timestamp=func))
            try:
                namespace["test_is_timestamp"](None)
                caught = False
            except AssertionError:
                caught = True
        return [caught, [value(args) for args in inputs]]

    lines = source.splitlines(keepends=True)
    rows, skipped = [], []
    for d, (before, choices) in enumerate(rules):
        expr, = (x for x in ast.walk(fn) if isinstance(x, ast.expr)
                 and ast.get_source_segment(source, x) == before)
        k = expr.lineno - 1
        original = lines[k].rstrip("\n")
        assert expr.lineno == expr.end_lineno and original.count(before) == 1
        expected = kind(expr, params)
        assert expected is not None
        for after in choices:
            if kind(ast.parse(after, mode="eval").body, params) is not expected:
                skipped.append([before, after])
                continue
            changed = original.replace(before, after)
            text = "".join(lines[:k] + [changed + "\n"] + lines[k+1:])
            rows.append(dict(line=k+1, original=original, changed=changed, d=d,
                             type=expected.__name__, result=run(text)))
    print(json.dumps(dict(baseline=run(source), rows=rows, skipped=skipped)))


if __name__ == "__main__":
    main()
