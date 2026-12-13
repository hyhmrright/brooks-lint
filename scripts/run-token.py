"""Execute only pinned module files and generated edits. Claims arrive as data."""
from contextlib import redirect_stdout
import importlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from token_mutations import generate

# module path, test selector, expected number of test cases
SCOPES = {
    'booleanize': ('string_utils.manipulation', 'test_booleanize.BooleanizeTestCase', 4),
    'strtobool': ('decouple', 'tests/test_strtobool.py', 13),
    'asbool': ('pyramid.settings', 'test_settings.Test_asbool', 8),
}


def run_case(request):
    module, selector, count = SCOPES[request['entry']]
    sys.path[:0] = ['.', 'tests', 'src']
    call = getattr(importlib.import_module(module), request['entry'])
    outputs = []
    for value in request['inputs']:
        try:
            outputs.append(call(value))
        except ValueError:
            outputs.append('ValueError')
    log = io.StringIO()
    if selector.endswith('.py'):
        import pytest

        class Results:
            def __init__(self):
                self.calls = []

            def pytest_runtest_logreport(self, report):
                if report.when == 'call':
                    self.calls.append(report)

        results = Results()
        with redirect_stdout(log):
            code = pytest.main(['-q', '-p', 'no:cacheprovider', selector], plugins=[results])
        if code not in (0, 1) or len(results.calls) != count or any(r.skipped for r in results.calls):
            raise RuntimeError(log.getvalue())
        failures = sum(r.failed for r in results.calls)
        if bool(code) != bool(failures):
            raise RuntimeError(log.getvalue())
    else:
        suite = unittest.defaultTestLoader.loadTestsFromName(selector)
        result = unittest.TextTestRunner(stream=log).run(suite)
        if result.testsRun != count or result.errors or result.skipped:
            raise RuntimeError(log.getvalue())
        failures = len(result.failures)
    return dict(failures=failures, outputs=outputs)


def execute(request):
    source, *rest = request['files']
    edits = generate(source['content'], request['entry'], request['seed'])
    words = [e['witness'] for e in edits if e['group'].startswith('omit:')]
    if '--words' in sys.argv:
        return words
    inputs = list(dict.fromkeys([e['witness'] for e in edits] + request['claims']))
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        for file in rest:
            path = root / file['path']
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(file['content'])
        target = root / source['path']
        target.parent.mkdir(parents=True, exist_ok=True)
        if request['entry'] == 'asbool':
            (target.parent / '__init__.py').touch()

        def run(content):
            target.write_text(content)
            return json.loads(subprocess.check_output(
                [sys.executable, '-B', str(Path(__file__).resolve()), '--case'], cwd=tmp,
                env={**os.environ, 'PYTEST_DISABLE_PLUGIN_AUTOLOAD': '1'},
                input=json.dumps(dict(entry=request['entry'], inputs=inputs)), text=True, timeout=20))

        baseline = run(source['content'])
        if baseline['failures']:
            raise ValueError("Baseline failed")
        for edit in edits:
            edit.update(run(edit.pop('source')))
            i = inputs.index(edit['witness'])
            if edit['outputs'][i] == baseline['outputs'][i]:
                raise ValueError("Ineffective edit")
        return dict(words=words, inputs=inputs, baseline=baseline['outputs'], edits=edits)


if __name__ == '__main__':
    print(json.dumps((run_case if sys.argv[1:] == ['--case'] else execute)(json.load(sys.stdin))))
