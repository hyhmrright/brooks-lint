"""Run reviewed upstream scopes and probe inputs against pinned edits."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory

from alias_variants import mutate, variants, vocabulary

PROJECTS = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex/alias-projects.json').read_text())
GO_TEST = '''
package strutil_test
import ("encoding/json"; "os"; "testing"; "github.com/gookit/goutil/strutil")
func TestAliasProbe(t *testing.T) {
    data, err := os.ReadFile("../inputs.json")
    var inputs []string
    if err != nil || json.Unmarshal(data, &inputs) != nil { t.Fatal("missing inputs") }
    outputs := []any{}
    for _, s := range inputs {
        v, err := strutil.ToBool(s)
        if err != nil { outputs = append(outputs, "invalid") } else { outputs = append(outputs, v) }
    }
    b, err := json.Marshal(outputs)
    if err != nil || os.WriteFile("../outputs.json", b, 0600) != nil { t.Fatal("output failure") }
}
'''
TS_TEST = '''
import { readFileSync, writeFileSync } from 'node:fs';
test('alias probe', () => {
  const action = parseBoolean();
  const outputs = JSON.parse(readFileSync('inputs.json', 'utf8')).map((value: string) => {
    const result = action['~run']({typed: true, value}, {});
    return result.issues ? 'invalid' : result.value;
  });
  writeFileSync('outputs.json', JSON.stringify(outputs));
});
'''


def checked_run(args, root, env):
    proc = subprocess.run(args, cwd=root, env={**os.environ, **env}, capture_output=True,
                          text=True, timeout=90)
    if proc.returncode not in (0, 1):
        raise RuntimeError(proc.stderr[-1000:])
    return proc


def run(root, entry, inputs, test):
    if entry == 'strtobool':
        data = subprocess.check_output([sys.executable, '-B', str(Path(__file__).with_name('run-token.py').resolve()),
                                        '--case'], cwd=root, text=True, timeout=30,
                                       input=json.dumps(dict(entry=entry, inputs=inputs)))
        return json.loads(data)

    output = root / 'outputs.json'
    output.unlink(missing_ok=True)
    if entry == 'StrToBool':
        proc = checked_run(['go', 'test', '-json', '-count=1', '-run',
                            '^(TestStringToBool|TestAliasProbe)$', './strutil'], root,
                           dict(GOWORK='off', GOPROXY='off', GOTOOLCHAIN='local', GOENV='off'))
        events = [json.loads(line) for line in proc.stdout.splitlines()]
        statuses = {e['Test']: e['Action'] for e in events if 'Test' in e and e['Action'] in ('pass', 'fail')}
        if statuses.get('TestAliasProbe') != 'pass' or 'TestStringToBool' not in statuses:
            raise RuntimeError(proc.stderr[-500:] + proc.stdout[-600:])
        failures = int(statuses['TestStringToBool'] == 'fail')
    else:
        proc = checked_run(['node_modules/.bin/vitest', 'run', test, '--reporter=json'], root, {})
        report = json.loads(proc.stdout)
        cases = report['testResults'][0]['assertionResults']
        if (len(cases) != 50 or any(c['status'] not in ('passed', 'failed') for c in cases)
                or not any(c['title'] == 'alias probe' and c['status'] == 'passed' for c in cases)):
            raise ValueError('Unexpected Vitest scope')
        failures = sum(c['status'] == 'failed' for c in cases)
    if bool(failures) != bool(proc.returncode):
        raise ValueError('Runner status mismatch')
    return dict(failures=failures, outputs=json.loads(output.read_text()))


def prepare(root, project, parent):
    repo = Path(parent) / project['repo'].split('/')[-1]
    entry = project['entry']
    paths = {'strtobool': list(project['files']), 'StrToBool': [], 'parseBoolean': ['library/src']}[entry]
    archive = subprocess.check_output(['git', 'archive', project['commit'], *paths], cwd=repo)
    with tarfile.open(fileobj=io.BytesIO(archive)) as files:
        files.extractall(root, filter='data')
    for path, digest in project['files'].items():
        if hashlib.sha256((root / path).read_bytes()).hexdigest() != digest:
            raise ValueError(path)
    if entry == 'StrToBool':
        (root / 'strutil/alias_probe_test.go').write_text(GO_TEST)
    if entry == 'parseBoolean':
        (root / 'node_modules').symlink_to(Path(os.environ['BROOKS_NODE_MODULES']).resolve())
        with (root / list(project['files'])[-1]).open('a') as file:
            file.write(TS_TEST)


def observe(project, parent, seed, claims, probes):
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        prepare(root, project, parent)
        entry = project['entry']
        path = root / next(iter(project['files']))
        test = list(project['files'])[-1]
        source = path.read_text()
        groups = vocabulary(entry, source)
        edits = variants(groups, seed)
        inputs = list(dict.fromkeys([e['witness'] for e in edits] + probes + claims))
        (root / 'inputs.json').write_text(json.dumps(inputs))
        baseline = run(root, entry, inputs, test)
        if baseline['failures']:
            raise ValueError('Broken baseline')
        for e in edits:
            path.write_text(mutate(source, entry, e))
            e.update(run(root, entry, inputs, test))
        return dict(groups=groups, inputs=inputs, baseline=baseline['outputs'], edits=edits)


def execute(request):
    parent = request['parent']
    tables = []
    for p in PROJECTS:
        repo = Path(parent) / p['repo'].split('/')[-1]
        source = subprocess.check_output(['git', 'show', p['commit'] + ':' + next(iter(p['files']))],
                                         cwd=repo, text=True)
        tables.append(vocabulary(p['entry'], source))
    if '--tables' in sys.argv:
        return tables
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs = [pool.submit(observe, p, parent, request['seed'], request['claims'][i], request['probes'][i])
                for i, p in enumerate(PROJECTS)]
        return [j.result() for j in jobs]


if __name__ == '__main__':
    print(json.dumps(execute(json.load(sys.stdin))))
