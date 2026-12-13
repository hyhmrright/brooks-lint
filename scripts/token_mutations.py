"""Generate membership changes from a reviewed Python source snapshot."""
import ast
import hashlib


def literals(node):
    if (isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
            and node.func.id == "frozenset" and len(node.args) == 1 and not node.keywords):
        node = node.args[0]
    if not isinstance(node, (ast.Tuple, ast.Set, ast.List)):
        raise ValueError("Expected literal tokens")
    if not all(isinstance(x, ast.Constant) and type(x.value) is str and x.value for x in node.elts):
        raise ValueError("Expected nonempty strings")
    return sorted({x.value for x in node.elts})


def generate(source, entry, seed):
    tree = ast.parse(source)
    function, = [f for f in tree.body if isinstance(f, ast.FunctionDef) and f.name == entry]
    if any(isinstance(n, (ast.Lambda, ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))
           and n is not function for n in ast.walk(function)):
        raise ValueError("Nested scopes unsupported")
    sites = sorted((n for n in ast.walk(function) if isinstance(n, ast.Compare)
                    and len(n.ops) == 1 and isinstance(n.ops[0], ast.In)), key=lambda n: n.lineno)
    if not sites:
        raise ValueError("No membership decision")
    if len({s.lineno for s in sites}) != len(sites):
        raise ValueError("Multiple decisions on a line")
    tables = {}
    for site in sites:
        node = site.comparators[0]
        if isinstance(node, ast.Name):
            node, = [a.value for a in tree.body if isinstance(a, ast.Assign)
                     and any(isinstance(t, ast.Name) and t.id == node.id for t in a.targets)]
        tables[site.lineno] = literals(node)
    words = tables[sites[0].lineno]
    known = {w for group in tables.values() for w in group}
    fragments = {w[i:j] for w in words for i in range(len(w))
                 for j in range(i + 1, len(w) + 1)} - known
    aliases = {'on', 'ok', 'enabled', 'enable', 'active', 'affirmative', 'yeah', 'yep', '2'} - known
    site = sites[0]
    # The generated predicates repeat the left operand. Only permit a local
    # name or a known string normalization on a local name.
    operand = site.left
    if isinstance(operand, ast.Call):
        if (not isinstance(operand.func, ast.Attribute) or operand.func.attr not in {'lower', 'casefold'}
                or operand.args or operand.keywords):
            raise ValueError("Unsupported normalization")
        operand = operand.func.value
    if not isinstance(operand, ast.Name):
        raise ValueError("Unsupported membership operand")
    left = ast.unparse(site.left)
    base = ast.unparse(site)
    lines = source.splitlines(keepends=True)
    if site.lineno != site.end_lineno:
        raise ValueError("Multiline decision unsupported")
    line = lines[site.lineno - 1].encode()
    before = line[:site.col_offset].decode()
    after = line[site.end_col_offset:].decode()

    def rotate(group, items):
        def rank(value):
            return hashlib.sha256(f'{seed}:{group}:{value}'.encode()).digest()
        order = sorted(items, key=rank)
        if len(order) < 3:
            raise ValueError("Not enough distinct alternatives")
        return [tuple(order[n::3]) for n in range(3)]

    def variant(group, slot, expression, witness):
        edited = lines.copy()
        edited[site.lineno - 1] = before + '(' + expression + ')' + after
        return dict(group=group, slot=slot, expression=expression, witness=witness,
                    source=''.join(edited))

    changes = []
    for word in words:
        changes.append(variant('omit:' + word, 0, f'{base} and {left} != {word!r}', word))
    for group in ('prefix', 'suffix', 'fragment', 'alias'):
        values = {'fragment': fragments, 'alias': aliases}.get(group, words)
        for slot, subset in enumerate(rotate(group, values)):
            witness = subset[0]
            predicate = f'{left} in {subset!r}'
            if group == 'prefix':
                predicate = f'{left}.startswith({subset!r})'
                witness += '!'
            elif group == 'suffix':
                predicate = f'{left}.endswith({subset!r})'
                witness = '!' + witness
            changes.append(variant(group, slot, f'{base} or {predicate}', witness))
    return changes
