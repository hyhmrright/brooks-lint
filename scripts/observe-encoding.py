"""Opt-in, isolated observer for the pinned encoding fixture."""
import json
import os
import sys

import pytest

sys.path.insert(0, os.getcwd())
from itsdangerous import encoding
from itsdangerous.exc import BadData


class Outcomes:
    def __init__(self):
        self.cases = {}

    def pytest_runtest_logreport(self, report):
        if report.when == "call":
            if report.nodeid in self.cases or report.skipped:
                raise ValueError(report.nodeid)
            outcome = report.outcome
            if report.failed:
                if "AssertionError" in report.longreprtext:
                    outcome = "failed"
                elif "itsdangerous.exc.BadData: Invalid base64-encoded data" in report.longreprtext:
                    outcome = "BadData"
                else:
                    raise ValueError(report.longreprtext)
            self.cases[report.nodeid] = outcome


def observe(name, arg, *args):
    if name in ("bytes_to_int", "base64_encode"):
        arg = bytes.fromhex(arg)
    try:
        value = getattr(encoding, name)(arg, *args)
    except BadData:
        return {"exception": "BadData"}
    return value.hex() if isinstance(value, bytes) else value


cases = json.load(sys.stdin)
outputs = [observe(*case) for case in cases]
results = Outcomes()
code = pytest.main(["-q", "-p", "no:cacheprovider", "--noconftest", "test_encoding.py"], plugins=[results])
if code not in (0, 1) or len(results.cases) != 8 or bool(code) != any(v != "passed" for v in results.cases.values()):
    raise ValueError("Incomplete test run")
print(json.dumps(dict(outputs=outputs, tests=results.cases)))
