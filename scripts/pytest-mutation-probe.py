"""Run one isolated, pinned transfer witness or pytest selection."""
import json
import sys
from pathlib import Path

import pytest

root = Path.cwd()
sys.path.insert(0, str(root / "src" if (root / "src").exists() else root))


def witness(project, value):
    if project == "inflection":
        from inflection import camelize
        return camelize(value, False)
    if project == "markupsafe":
        from markupsafe import escape
        return str(escape(value))
    if project == "python-semver":
        from semver import Version
        return str(Version.parse(value).bump_minor())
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
