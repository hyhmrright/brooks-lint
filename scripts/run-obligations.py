"""Execute reviewed changes in clean copies. No report text enters source."""
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import alias_runner
import ledger_cases
import retention_cases
from alias_variants import mutate, variants, vocabulary


PROJECTS = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex/obligation-projects.json').read_text())
GO_TEST = '''
package backoff
import ("encoding/json"; "os"; "testing"; "time"; "strconv")
func TestProbe(t *testing.T) {
    data, err := os.ReadFile("inputs.json")
    var inputs [][4]float64
    if err != nil || json.Unmarshal(data, &inputs) != nil { t.Fatal("missing inputs") }
    outputs := []string{}
    for _, x := range inputs {
        b := Backoff{Min:time.Duration(x[0]),Max:time.Duration(x[1]),Factor:x[2]}
        outputs = append(outputs, strconv.FormatInt(int64(b.ForAttempt(x[3])),10))
    }
    b, err := json.Marshal(outputs)
    if err != nil || os.WriteFile("outputs.json", b, 0600) != nil { t.Fatal("output failure") }
}
'''
TS_TEST = '''
import { readFileSync, writeFileSync } from 'node:fs';
test('parts probe', () => {
  const values = JSON.parse(readFileSync('inputs.json', 'utf8'));
  writeFileSync('outputs.json', JSON.stringify(values.map(args => splitByCase(...args))));
});
'''

# Each label denotes one source duty and one corrective assertion family.
# Different edits of a duty stay visible for recall and refutation.
DELAY = [
    ('minimum default', 'min <= 0', 'min == 0'),
    ('minimum default', 'min <= 0', 'min < 0'),
    ('maximum default', 'max <= 0', 'max == 0'),
    ('maximum default', 'max <= 0', 'max < 0'),
    ('maximum default', 'max = 10 * time.Second', 'max = time.Second'),
    ('factor default', 'factor <= 0', 'factor == 0'),
    ('factor default', 'factor <= 0', 'factor < 0'),
    ('inverted bounds', 'return max\n\t}\n\tfactor', 'return min\n\t}\n\tfactor'),
    ('attempt exponent', 'math.Pow(factor, attempt)', 'math.Pow(factor, math.Floor(attempt))'),
    ('overflow cap', 'durf > maxInt64', 'false'),
    ('lower clamp', 'dur < min', 'false'),
    ('upper clamp', 'dur > max', 'false'),
    ('nanosecond truncation', 'time.Duration(durf)', 'time.Duration(math.Round(durf))'),
]
PARTS = [
    ('default separators', '"-", "_", "/", "."', '"-", "_", "/"'),
    ('default separators', '"-", "_", "/", "."', '"-", "_", "."'),
    ('custom separators', 'separators ?? STR_SPLITTERS', 'separators?.length ? separators : STR_SPLITTERS'),
    ('custom separators', 'separators ?? STR_SPLITTERS', 'STR_SPLITTERS'),
    ('digit transitions', 'return undefined;', 'return false;'),
    ('digit transitions', 'return undefined;', 'return true;'),
    ('empty leading part', 'parts.push(buff);\n      buff = "";', 'if (parts.length || buff) parts.push(buff);\n      buff = "";'),
    ('empty trailing part', '\n  parts.push(buff);', '\n  if (buff) parts.push(buff);'),
    ('adjacent separators', 'parts.push(buff);\n      buff = "";', 'if (buff) parts.push(buff);\n      buff = "";'),
    ('acronym boundary', 'buff.length > 1', 'buff.length > 2'),
    ('acronym boundary', 'buff.length > 1', 'buff.length > 0'),
    ('rising edge', 'previousUpper === false', 'false'),
]


# Follow-up only. These changes were designed after inspecting discovery
# misses. Keep the original comparison reproducible on the initial rows.
FOLLOW_UP = {
    'ForAttempt': [
        ('minimum default', 'min <= 0', 'min <= 0 && b.Max <= 0'),
        ('minimum default', 'min <= 0', 'min <= 1'),
        ('maximum default', 'max <= 0', 'max <= 0 && b.Min <= 0'),
        ('maximum default', 'max <= 0', 'max <= 2'),
        ('maximum default', 'max = 10 * time.Second', 'max = 9 * time.Second'),
        ('factor default', 'factor <= 0', 'factor <= 0 && b.Max <= 0'),
        ('factor default', 'factor <= 0', 'factor <= 1'),
        ('inverted bounds', 'min >= max', 'false'),
        ('attempt exponent', 'math.Pow(factor, attempt)', 'math.Pow(factor, math.Min(attempt, 2))'),
        ('overflow cap', 'durf > maxInt64', 'durf > 1000000000'),
        ('overflow cap', 'if durf > maxInt64 {\n\t\treturn max', 'if durf > maxInt64 {\n\t\treturn min'),
    ],
    'splitByCase': [
        ('custom rising edge', 'previousUpper === false', 'separators === undefined && previousUpper === false'),
        ('custom falling edge', 'buff.length > 1', 'buff.length > 1 && (!separators || separators.some(s => str.includes(s)))'),
        ('literal separators', '(splitters as unknown as string).includes(char)', 'splitters.join("").includes(char)'),
        ('literal separators', '(splitters as unknown as string).includes(char)', '!/[a-z0-9]/i.test(char) && splitters.includes(char)'),
        ('digit transitions', 'const isUpper = isUppercase(char);', 'const isUpper = previousUpper && /[0-9]/.test(char) ? true : isUppercase(char);'),
        ('repeated falling edge', 'buff.length > 1', 'buff.length > 1 && !fell'),
        ('falling edge state', 'buff = lastChar + char;\n        previousUpper = isUpper;', 'buff = lastChar + char;'),
    ],
}


def plan(entry, source, seed):
    if entry in ('StrToBool', 'parseBoolean'):
        for item in variants(vocabulary(entry, source), seed):
            direction = 'true' if item['flag'] else 'false'
            key = ('accept ' if item['kind'] == 'omit' else 'reject as ') + direction
            yield key, item['kind'] + str(item['slot']), mutate(source, entry, item)
        if entry == 'StrToBool':
            changes = [('normalize case', 'lower := strings.ToLower(s)', 'lower := s')]
        else:
            changes = [('normalize case', 'v.toLowerCase()', 'v'),
                       ('normalize case', 'v.toLowerCase()', 'v === v.toUpperCase() ? v.toLowerCase() : v'),
                       ('preserve spaces', 'v.toLowerCase()', 'v.trim().toLowerCase()')]
    elif entry in retention_cases.CHANGES:
        changes = retention_cases.CHANGES[entry]
    elif entry in ledger_cases.CHANGES:
        changes = ledger_cases.CHANGES[entry]
    else:
        changes = DELAY if entry == 'ForAttempt' else PARTS
    for name, before, after in changes:
        if source.count(before) != 1:
            raise ValueError((entry, name, before))
        yield name, before + ' -> ' + after, source.replace(before, after)


def run(root, entry, inputs, test):
    if entry in ('StrToBool', 'parseBoolean'):
        return alias_runner.run(root, entry, inputs, test)
    output = root / 'outputs.json'
    output.unlink(missing_ok=True)
    if entry == 'roundTo':
        return retention_cases.run_node(root)
    if entry in ('ForAttempt', 'capacityPool', 'ApproxEqual'):
        root = root / 'r1' if entry == 'ApproxEqual' else root
        proc = alias_runner.checked_run(['go', 'test', '-json', '-count=1', '.'], root,
                                        dict(GOWORK='off', GOPROXY='off', GOTOOLCHAIN='local', GOENV='off'))
        events = [json.loads(line) for line in proc.stdout.splitlines()]
        statuses = {e['Test']: e['Action'] for e in events if 'Test' in e and e['Action'] in ('pass', 'fail')}
        if statuses.get('TestProbe') != 'pass' or len(statuses) != (13 if entry in ('capacityPool', 'ApproxEqual') else 11):
            raise ValueError(proc.stdout[-600:] + proc.stderr[-500:])
        failures = sum(v == 'fail' for v in statuses.values())
    else:
        # node:test can also emit TAP on stdout when used alongside Vitest.
        report = root / 'vitest.json'
        report.unlink(missing_ok=True)
        proc = alias_runner.checked_run(['node_modules/.bin/vitest', 'run', test, '--reporter=json',
                                         '--outputFile=vitest.json'], root, {})
        cases = json.loads(report.read_text())['testResults'][0]['assertionResults']
        if (len(cases) != (3 if entry in ('isPlainObject', 'symbolObject') else 64) or any(c['status'] not in ('passed', 'failed') for c in cases)
                or not any(c['title'] == 'parts probe' and c['status'] == 'passed' for c in cases)):
            raise ValueError('Unexpected Vitest scope')
        failures = sum(c['status'] == 'failed' for c in cases)
    if bool(failures) != bool(proc.returncode):
        raise ValueError('Runner status mismatch')
    return dict(failures=failures, outputs=json.loads(output.read_text()))


def observe(project, parent, seed, inputs, expanded, recheck=False, history=False):
    entry = project['entry']
    test = list(project['files'])[1]
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        alias_runner.prepare(root, project, parent)
        if entry in ('ForAttempt', 'capacityPool'):
            (root / 'probe_test.go').write_text(ledger_cases.GO if entry == 'capacityPool' else GO_TEST)
        if entry == 'ApproxEqual':
            (root / 'r1/probe_test.go').write_text(retention_cases.GO)
        if entry == 'roundTo':
            (root / 'probe.mjs').write_text(retention_cases.JS)
        if entry in ('splitByCase', 'isPlainObject', 'symbolObject'):
            (root / 'node_modules').symlink_to(Path(os.environ['BROOKS_NODE_MODULES']).resolve())
            with (root / test).open('a') as file:
                file.write({'isPlainObject': ledger_cases.TS, 'symbolObject': retention_cases.TS}.get(entry, TS_TEST))
        path = root / next(iter(project['files']))
        source = path.read_text()
        (root / 'inputs.json').write_text(json.dumps(inputs))
        original = run(root, entry, inputs, test)
        if len(original['outputs']) != len(inputs):
            raise ValueError('Truncated baseline')
        if original['failures']:
            raise ValueError('Baseline failed')
        rows = []

        def record(group, change):
            observed = run(root, entry, inputs, test)
            delta = {i: v for i, v in enumerate(observed['outputs']) if v != original['outputs'][i]}
            if len(observed['outputs']) != len(inputs):
                raise ValueError('Truncated output')
            rows.append(dict(group=group, change=change, failures=observed['failures'], delta=delta))

        def record_extra():
            edits = retention_cases.rounding_edits(source) if entry == 'roundTo' else ledger_cases.RECHECK[entry]
            for group, before, after in edits:
                if source.count(before) != 1:
                    raise ValueError((group, before))
                edited = source.replace(before, after)
                if group == 'custom repetition':
                    edited = edited.replace('let previousUpper:', 'const seen = new Set<string>(); let previousUpper:')
                path.write_text(edited)
                record(group, before + ' -> ' + after)
        if recheck:
            record_extra()
            return dict(inputs=inputs, baseline=original['outputs'], rows=rows)

        for group, change, edited in plan(entry, source, seed):
            path.write_text(edited)
            record(group, change)
        for name, before, after in (FOLLOW_UP.get(entry, []) if expanded else []):
            if source.count(before) != 1:
                raise ValueError((name, before))
            edited = source.replace(before, after)
            if name == 'repeated falling edge':
                edited = edited.replace('let previousUpper:', 'let fell = false; let previousUpper:').replace(
                    'const lastChar = buff.at(-1);', 'fell = true; const lastChar = buff.at(-1);')
            path.write_text(edited)
            record(name, before + ' -> ' + after)
            rows[-1]['followUp'] = True
        if history and entry != 'symbolObject':
            record_extra()
        if entry == 'StrToBool':
            path.write_text(source)
            wrapper = root / test
            original_wrapper = wrapper.read_text()
            before = 'return comfunc.StrToBool(strings.TrimSpace(s))'
            if before not in original_wrapper:
                raise ValueError('Wrapper drift')
            wrapper.write_text(original_wrapper.replace(before, 'return comfunc.StrToBool(s)', 1))
            record('trim edges', 'remove ToBool trim')
        return dict(inputs=inputs, baseline=original['outputs'], rows=rows)


if __name__ == '__main__':
    request = json.load(sys.stdin)
    if request.get('retention') or request.get('history'):
        name = 'ledger-projects.json' if request.get('history') else 'retention-projects.json'
        PROJECTS = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex' / name).read_text())
        if request.get('recheck'):
            PROJECTS = [p for p in PROJECTS if p['entry'] == 'roundTo']
        for project in PROJECTS:
            if project['entry'] == 'isPlainObject':
                project['entry'] = 'symbolObject'
    elif request.get('ledger'):
        PROJECTS = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex/ledger-projects.json').read_text())
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(observe, p, request['parent'], request['seed'], values, request['expanded'],
                            request.get('recheck', False), request.get('history', False))
                for p, values in zip(PROJECTS, request['inputs'], strict=True)]
        print(json.dumps([job.result() for job in jobs]))
