"""Run fixed source edits only. The caller supplies JSON arguments, never code."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import alias_runner
import retention_cases

NAMES = [
    ('device', '|prn', ''),
    ('device', '|aux', ''),
    ('case', '$/iv;', '$/v;'),
    ('com digits', r'com[\d²³¹]', r'com[\d¹]'),
    ('lpt digits', r'lpt[\d²³¹]', r'lpt[\d³]'),
    ('digit count', r'com[\d²³¹]', r'com[\d²³¹]+'),
    ('padding', ') *', ') ?'),
    ('padding', ') *', r')\s*'),
    ('extension', r'(?:\..*)?', r'(?:\..+)?'),
    ('extension', r'(?:\..*)?', r'(?:\.[^.]*)?'),
    ('start', '^(?:con', '(?:con'),
    ('end', '$/iv;', '/iv;'),
]

QUERY = [
    ('keep precedence', 'Array.isArray(options.keepQueryParameters)',
     'Array.isArray(options.keepQueryParameters) && options.removeQueryParameters !== true'),
    ('empty keep', 'Array.isArray(options.keepQueryParameters)', 'options.keepQueryParameters?.length'),
    ('keep decoded', 'getKey(parameter), options.keepQueryParameters', 'parameter[0], options.keepQueryParameters'),
    ('remove all', 'searchParameters = [];', 'searchParameters = searchParameters.slice(1);'),
    ('remove decoded', 'getKey(parameter), options.removeQueryParameters', 'parameter[0], options.removeQueryParameters'),
    ('optional sort', 'if (options.sortQueryParameters)', 'if (true)'),
    ('key ordering', 'leftKey < rightKey', 'leftKey.toLowerCase() < rightKey.toLowerCase()'),
    ('key ordering', 'leftKey < rightKey ? -1 : (leftKey > rightKey ? 1 : 0)', 'leftKey.localeCompare(rightKey)'),
    ('stable sort', 'leftKey > rightKey ? 1 : 0', 'leftKey > rightKey ? 1 : -1'),
    ('stable sort', 'leftKey > rightKey ? 1 : 0', 'leftKey > rightKey ? 1 : left[1].localeCompare(right[1])'),
    ('repeat keys', 'new URLSearchParams(searchParameters)', 'new URLSearchParams(Object.fromEntries(searchParameters))'),
]

# Separate report-informed challenges. Never include in the original score.
CHALLENGE = [
    ('unsorted keep', 'testParameter(getKey(parameter), options.keepQueryParameters)',
     'options.sortQueryParameters ? testParameter(getKey(parameter), options.keepQueryParameters) : true'),
    ('keep case', 'getKey(parameter), options.keepQueryParameters', 'getKey(parameter).toLowerCase(), options.keepQueryParameters'),
    ('sort case', 'leftKey < rightKey ? -1 : (leftKey > rightKey ? 1 : 0)',
     'leftKey.toLowerCase() < rightKey.toLowerCase() ? -1 : (leftKey.toLowerCase() > rightKey.toLowerCase() ? 1 : 0)'),
]

PROBE = """
import normalizeUrl from './index.js';
import { readFileSync, writeFileSync } from 'node:fs';
const args = JSON.parse(readFileSync('inputs.json', 'utf8'));
writeFileSync('outputs.json', JSON.stringify(args.map(a => normalizeUrl(...a))));
"""
NAME_PROBE = PROBE.replace('import normalizeUrl', 'import { windowsReservedNameRegex }').replace(
    'normalizeUrl(...a)', 'windowsReservedNameRegex().test(a[0])')


def observe(parent, project, inputs, assertions=None):
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        alias_runner.prepare(root, project, parent)
        path = root / 'index.js'
        source = path.read_text()
        probe, count, edits = {
            'windowsReservedNameRegex': (NAME_PROBE, 1, NAMES),
            'normalizeUrl': (PROBE, 88, QUERY + CHALLENGE),
            'roundTo': (retention_cases.JS, 11, retention_cases.CHANGES['roundTo']),
        }[project['entry']]
        if project['entry'] == 'roundTo':
            edits = edits + list(retention_cases.rounding_edits(source))
        (root / 'probe.mjs').write_text(probe)
        (root / 'inputs.json').write_text(json.dumps(inputs))

        if assertions:
            # Assertions are JSON data. Keep the fixed adapter identical to the probe.
            (root / 'expected.json').write_text(json.dumps(assertions))
            checks = probe.replace("'inputs.json'", "'assertions.json'").replace("'outputs.json'", "'actual.json'")
            (root / 'assertions.json').write_text(json.dumps([a['args'] for a in assertions]))
            (root / 'checks.mjs').write_text(checks + """
import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
test('fixed probe assertions', () => {
  const expected = JSON.parse(readFileSync('expected.json')).map(a => a.expected);
  deepStrictEqual(JSON.parse(readFileSync('actual.json')), expected);
});
""")
            with (root / 'test.js').open('a') as file:
                file.write("\nimport './checks.mjs';\n")
            count += 1

        def run():
            (root / 'outputs.json').unlink(missing_ok=True)
            result = retention_cases.run_node(root, count)
            if len(result['outputs']) != len(inputs):
                raise ValueError('Incomplete probe')
            return result

        original = run()
        if original['failures']:
            raise ValueError('Broken baseline')
        rows = []
        for group, before, after in edits:
            if source.count(before) != 1:
                raise ValueError(before)
            line = source[:source.index(before)].count('\n') + 1
            changed = source.replace(before, after)
            path.write_text(changed)
            result = run()
            delta = {i: value for i, value in enumerate(result['outputs']) if value != original['outputs'][i]}
            rows.append(dict(group=group, change=before + ' -> ' + after, line=line,
                             replacement=changed.splitlines()[line - 1].strip(),
                             failures=result['failures'], delta=delta))
            if (group, before, after) in CHALLENGE:
                rows[-1]['challenge'] = True
        return dict(inputs=inputs, baseline=original['outputs'], rows=rows)


if __name__ == '__main__':
    projects = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex/contrast-projects.json').read_text())
    request = json.load(sys.stdin)
    print(json.dumps([observe(sys.argv[1], p, args, checks) for p, args, checks in
                      zip(projects, request['inputs'], request['checks'], strict=True)]))
