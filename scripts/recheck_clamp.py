"""Execute reviewed AST edits on pinned clamp functions. No report text is code."""
from __future__ import annotations

import ast
import copy
import hashlib
import itertools
import json
import math
import sys


def target(source):
    fn, = [n for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name == 'clamp']
    return fn


def compile_fn(fn):
    namespace = {}
    tree = ast.fix_missing_locations(ast.Module(body=[fn], type_ignores=[]))
    exec(compile(tree, '<pinned clamp>', 'exec'), namespace)
    return namespace['clamp']


def checks(test, optional):
    if optional:
        cases = ast.literal_eval('(' + test.split('def test_clamp(')[0].split('@parametrize(')[-1])[1]
        assert len(cases) == 12
        return lambda fn: all([fn(*args) == expected for args, expected in cases])
    expressions = [s.test for f in ast.parse(test).body if isinstance(f, ast.FunctionDef)
                   and f.name in ('test_clamp_examples', 'test_clamp_transparent')
                   for s in f.body if isinstance(s, ast.Assert)]
    assert len(expressions) == 12
    code = [compile(ast.Expression(e), '<pinned assertion>', 'eval') for e in expressions]
    return lambda fn: all([eval(c, dict(clamp=fn, math=math, INF=math.inf, NAN=math.nan)) for c in code])


def changes(fn):
    names = [a.arg for a in fn.args.args]
    for node in ast.walk(fn):
        if isinstance(node, ast.If):
            yield node.lineno, ast.unparse(node.test), 'False'
            if isinstance(node.test, ast.Compare) and isinstance(node.test.ops[0], ast.Lt):
                yield node.lineno, ast.unparse(node.test), ast.unparse(node.test).replace(' < ', ' <= ')
        if not isinstance(node, ast.Return):
            continue
        expr = ast.unparse(node.value)
        for arg in names:
            if not any(isinstance(x, ast.Name) and x.id == arg for x in ast.walk(node)):
                continue
            for op in ('abs', 'int'):
                class Rewrite(ast.NodeTransformer):
                    def visit_Name(self, n):
                        if n.id != arg:
                            return n
                        return ast.Call(ast.Name(op, ast.Load()), [n], [])
                yield node.lineno, expr, ast.unparse(Rewrite().visit(copy.deepcopy(node.value)))
        if isinstance(node.value, ast.IfExp):
            a, b = node.value.body, node.value.orelse
            for first, second in [(a, b), (b, a)]:
                updated = copy.deepcopy(node.value)
                setattr(updated, 'body' if first is a else 'orelse', ast.BoolOp(ast.Or(), [first, second]))
                yield node.lineno, expr, ast.unparse(updated)
        if isinstance(node.value, ast.Call) and len(node.value.args) == 2:
            x, lo, hi = names
            yield node.lineno, expr, f'{x} if {lo} == {hi} else {expr}'
            for arg in (lo, hi):
                other = f'min({x}, {hi})' if arg == lo else f'max({x}, {lo})'
                yield node.lineno, expr, f'{other} if {arg} == 0 else {expr}'


def exploratory(fn, optional):
    """Extra return-path probes selected after inspecting the first reports."""
    x, lo, hi = (a.arg for a in fn.args.args)
    for node in ast.walk(fn):
        if not isinstance(node, ast.Return) or not isinstance(node.value, ast.Call):
            continue
        expr = ast.unparse(node.value)
        yield node.lineno, expr, f'{lo} if {lo} < {x} < {hi} else {expr}'
        if not optional:
            both = f"{lo} != -float('inf') and {hi} != float('inf')"
            yield node.lineno, expr, f'{lo} if {both} and {lo} < {x} < {hi} else {expr}'
            yield node.lineno, expr, f'min(max({x}, 0), {hi}) if {both} else {expr}'
            yield node.lineno, expr, f'min(max({x}, {lo}), 1) if {both} else {expr}'
            yield node.lineno, expr, f"{lo} if {hi} == float('inf') and {lo} != -float('inf') else {expr}"
            yield node.lineno, expr, f"{hi} if {lo} == -float('inf') and {hi} != float('inf') else {expr}"
            yield node.lineno, expr, f"0 if {lo} == -float('inf') and {hi} == float('inf') and -float('inf') < {x} < 0 else {expr}"


def observe(fn, args):
    try:
        result = fn(*args)
    except (ValueError, TypeError, OverflowError) as error:
        return type(error).__name__
    return result if math.isfinite(result) else str(result)


def related_sites(fn, line, edited):
    """Allow only explicit guard-to-raise and omitted-default dependencies."""
    for node in ast.walk(fn):
        if isinstance(node, ast.If) and node.lineno == line and len(node.body) == 1:
            if isinstance(node.body[0], ast.Raise):
                return [node.body[0].lineno]
    for node in ast.walk(edited):
        if isinstance(node, ast.IfExp) and node.lineno == line:
            for condition in ast.walk(node.test):
                if not isinstance(condition, ast.Compare) or not isinstance(condition.left, ast.Name):
                    continue
                if len(condition.ops) != 1 or not isinstance(condition.ops[0], ast.Eq):
                    continue
                defaults = fn.args.defaults
                for arg, value in zip(fn.args.args[-len(defaults):], defaults):
                    if arg.arg == condition.left.id and ast.dump(value) == ast.dump(condition.comparators[0]):
                        return [value.lineno]
    return []


def measure(data):
    source, test = data['source'], data['test']
    fn = target(source)
    optional = isinstance(fn.args.defaults[0], ast.Constant) and fn.args.defaults[0].value is None
    passes = checks(test, optional)
    original = compile_fn(fn)
    assert passes(original)
    rows = {}
    generated = list(changes(fn))
    primary = generated + data['legacy']
    for index, (line, before, after) in enumerate(primary + list(exploratory(fn, optional))):
        lines = source.splitlines()
        assert lines[line - 1].count(before) == 1, before
        lines[line - 1] = lines[line - 1].replace(before, after)
        edited = target('\n'.join(lines))
        key = (line, ast.unparse(edited))
        if key in rows:
            if len(generated) <= index < len(primary):
                rows[key][1]['legacy'].append(index - len(generated))
            continue
        candidate = compile_fn(edited)
        try:
            caught = not passes(candidate)
        except (ValueError, TypeError, OverflowError):
            caught = True
        rows[key] = (candidate, dict(line=line, before=before, after=after, caught=caught, panels=[],
                                generated=index < len(generated), related=related_sites(fn, line, edited),
                                exploratory=index >= len(primary),
                                legacy=[index - len(generated)] if len(generated) <= index < len(primary) else []))
    for scale in (1, 3, 7):
        points = [0, -scale, scale, -scale / 2, scale / 2, -scale * 2, scale * 2]
        inputs = [list(a) for n in range(2 if optional else 1, 4) for a in itertools.product(points, repeat=n)]
        baseline = [observe(original, a) for a in inputs]
        for a, y in zip(inputs, baseline):
            x, *bounds = a
            if len(bounds) == 2 and bounds[0] > bounds[1]:
                expected = bounds[0] if optional else 'ValueError'
            elif len(bounds) == 2:
                expected = sorted(a)[1]
            elif not bounds:
                expected = x
            else:
                expected = min(a) if optional else max(a)
            assert y == expected, (a, y, expected)
        for candidate, row in rows.values():
            delta = [[a, y, z] for a, y in zip(inputs, baseline) if (z := observe(candidate, a)) != y]
            # Numeric equality treats integral floats and integers identically.
            signature = [(a, float(z) if not isinstance(z, str) else z) for a, _, z in delta]
            row['panels'].append(dict(witness=delta[0] if delta else None, count=len(delta),
                                      digest=hashlib.sha256(json.dumps(signature).encode()).hexdigest()))
    # Test sensitivity by adding the first grid's distinguishing assertions
    # to the suite and independently executing them against every candidate.
    repairs = [row['panels'][0]['witness'] for _, row in rows.values()
               if not row['exploratory'] and not row['caught'] and row['panels'][0]['witness']]
    assert all(observe(original, a) == y for a, y, _ in repairs)
    for candidate, row in rows.values():
        row['repairedCaught'] = row['caught'] or any(observe(candidate, a) != y for a, y, _ in repairs)
    args = data['args']
    outputs = [observe(original, a) for a in args]
    for candidate, row in rows.values():
        row['delta'] = {k: z for k, a in enumerate(args) if (z := observe(candidate, a)) != outputs[k]}
    return dict(args=args, outputs=outputs, rows=[r for _, r in rows.values()])


if __name__ == '__main__':
    print(json.dumps(measure(json.load(sys.stdin)), allow_nan=False))
