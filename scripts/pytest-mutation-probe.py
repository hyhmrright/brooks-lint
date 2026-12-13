"""Run one isolated, pinned transfer witness or pytest selection."""
import json
import sys
from pathlib import Path

import pytest

root = Path.cwd()
sys.path.insert(0, str(root / "src" if (root / "src").exists() else root))


def witness(project, value, mode="default"):
    if project == "inflection":
        from inflection import camelize
        return camelize(value, False)
    if project == "markupsafe":
        from markupsafe import escape
        if mode in ("Proxy", "ReferenceStr"):
            sys.path.insert(0, str(root))
            from tests.test_escape import Proxy, ReferenceStr
            value = (Proxy if mode == "Proxy" else ReferenceStr)(value)
        if mode == "html":
            text = value
            class Safe:
                def __html__(self):
                    return "<b>safe</b>"
                def __str__(self):
                    return text
            value = Safe()
        if mode == "type":
            return type(escape(value)).__name__
        return str(escape(value))
    if project == "python-semver":
        from semver import Version
        if mode == "subclass":
            sys.path.insert(0, str(root / "tests"))
            from semverwithvprefix import SemVerWithVPrefix
            return str(SemVerWithVPrefix.parse(value).bump_minor())
        original = Version.parse(value)
        result = original.bump_minor()
        return str(original if mode == "original" else result)
    if project == "cachetools":
        from cachetools.keys import typedkey
        if isinstance(value, dict):
            def key(args, pairs):
                return typedkey(*args, **dict(pairs))
            return key(*value["left"]) == key(*value["right"])
        if value == "keyword-order":
            return typedkey(a=1, b=2) == typedkey(b=2, a=1)
        if value == "positional-types":
            return typedkey(1) != typedkey(1.0)
    if project == "humanize":
        from humanize import natural_list
        return natural_list(value)
    if project == "python-dotenv":
        from dotenv.variables import parse_variables
        return [repr(atom) for atom in parse_variables(value)]
    if project == "python-stringcase":
        from stringcase import capitalcase
        return capitalcase(value)
    if project == "humps":
        from humps import camelize
        return camelize(value)
    if project == "python-slugify":
        from slugify import smart_truncate
        return smart_truncate(value) if mode == "default" else smart_truncate(value, mode)
    raise ValueError(project)


class Evidence:
    def __init__(self, test):
        self.test = test
        self.ids = []
        self.assertions = []
        self.completed = []

    def pytest_collection_finish(self, session):
        self.ids = [item.nodeid for item in session.items]

    def pytest_runtest_makereport(self, item, call):
        if call.when == "call":
            self.completed.append(item.nodeid)
        if call.excinfo is None:
            return
        frame = call.excinfo.traceback[-1]
        if call.excinfo.type is AssertionError and self.test in (
                "tests/test_keys.py", "stringcase_test.py", "tests/test_legacy.py"):
            # unittest assertions raise inside the standard library.
            frame = next((f for f in reversed(call.excinfo.traceback)
                          if Path(f.path).resolve() == root / self.test), frame)
        if (call.when == "call" and call.excinfo.type is AssertionError
                and Path(frame.path).resolve() == root / self.test):
            self.assertions.append(f"{self.test}:{frame.lineno + 1}")


if __name__ == "__main__":
    if pytest.__version__ != "9.2.0":
        raise RuntimeError("Expected pytest 9.2.0")
    mode, name, arg = sys.argv[1:]
    if mode == "witness":
        print(json.dumps(witness(name, *json.loads(arg))))
    elif mode == "suite":
        evidence = Evidence(name)
        code = pytest.main(["-q", "--disable-warnings", "--tb=no", name, "-k", arg], plugins=[evidence])
        Path("evidence.json").write_text(json.dumps(vars(evidence)))
        sys.exit(code)
    else:
        raise ValueError(mode)
