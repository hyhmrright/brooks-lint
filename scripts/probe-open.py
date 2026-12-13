"""Opt in to running the pinned list tests on two disputed changes and a control."""
import ast
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def snapshot(repo, path, expected):
    data = subprocess.check_output(
        ["git", "show", "465744dd5668b7f411cce3104d87cfe6f9b0f9b2:" + path], cwd=repo)
    if digest(data) != expected:
        raise ValueError("Unreviewed snapshot")
    return data.decode()


# Run the real assertions, with only the documented public export in scope.
RUNNER = """
import json, pytest, sys
sys.path.insert(0, '.')
from humanize import natural_list
class Item:
    def __str__(self): return "friendly"
    def __repr__(self): return "internal"

class Results:
    def __init__(self):
        self.cases = {}
    def pytest_runtest_logreport(self, report):
        if report.when == 'call':
            assert report.nodeid not in self.cases
            if report.failed:
                assert 'AssertionError' in report.longreprtext
            self.cases[report.nodeid] = report.outcome

results = Results()
code = pytest.main(['-q', '-p', 'no:cacheprovider', 'test_lists.py'], plugins=[results])
assert len(results.cases) == 14 and set(results.cases.values()) <= {'passed', 'failed'}
failures = [k for k, v in results.cases.items() if v == 'failed']
assert code == int(bool(failures))
print(json.dumps([list(results.cases), failures, [natural_list('ab'), natural_list([Item()]), natural_list(['a', 'b'])]]))
"""


def observe(source, tests):
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "humanize").mkdir()
        (root / "humanize/__init__.py").write_text("from .lists import natural_list\n")
        (root / "humanize/lists.py").write_text(source)
        (root / "test_lists.py").write_text(tests)
        out = subprocess.check_output(
            [sys.executable, "-I", "-B", "-c", RUNNER], cwd=root, timeout=30,
            env=dict(HOME=directory, PATH=os.environ["PATH"], PYTEST_DISABLE_PLUGIN_AUTOLOAD="1"))
        return json.loads(out.splitlines()[-1])


def measure(repo):
    source = snapshot(repo, "src/humanize/lists.py", "622534ad0d9e026280ec627f363ebe8c4be0dbe6345561b570187f5c3be726a1")
    tests = snapshot(repo, "tests/test_lists.py", "26c6a91e9daf254878f59ec9da906867fe0d86df0848ca0cb10e8b954a7f98a0")
    cases, failures, baseline = observe(source, tests)
    if failures or baseline != ["a and b", "friendly", "a and b"]:
        raise ValueError("Unexpected baseline")
    edits = [
        ("string-input", '"ab"', "    item_list =", "    if isinstance(items, str): return items\n    item_list ="),
        ("repr", '[Item()] with str = friendly and repr = internal', "str(item)",
         "(item if isinstance(item, str) else repr(item))"),
        ("control", '["a", "b"]', "{item_list[0]} and {item_list[1]}", "{item_list[0]} or {item_list[1]}"),
    ]
    for i, (name, args, before, after) in enumerate(edits):
        if source.count(before) != 1:
            raise ValueError("Ambiguous change")
        mutant = source.replace(before, after)
        ast.parse(mutant)
        actual, caught, values = observe(mutant, tests)
        if actual != cases or values[i] == baseline[i] or bool(caught) != (name == "control"):
            raise ValueError("Unexpected execution evidence")
        yield dict(obligation=name, patch=[before, after], args=args, baseline=baseline[i], changed=values[i],
                   mutation=digest(mutant.encode()), cases=len(cases), failures=caught)


if __name__ == "__main__":
    print(json.dumps(list(measure(sys.argv[1])), indent=2))
