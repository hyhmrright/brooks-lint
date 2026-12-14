"""Execute only reviewed edits. Witness text never enters source files."""
import ast
import doctest
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

from alias_runner import checked_run, prepare

EDITS = {
    'CleanPath': [
        (17, 'precedence', 'routePath == ""', 'true'),
        (17, 'precedence', 'routePath == ""', 'routePath == "" || routePath != r.URL.Path'),
        (18, 'raw', 'r.URL.RawPath != ""', 'false'),
        (19, 'raw', 'r.URL.RawPath', 'r.URL.Path'),
        (21, 'fallback', 'r.URL.Path', 'r.URL.RawPath'),
        (23, 'clean', 'path.Clean(routePath)', 'path.Clean(routePath) + "/"'),
        (23, 'raw', 'path.Clean(routePath)', 'path.Clean(r.URL.Path)'),
    ],
    'simple_html_strip': [
        (487, 'comment boundaries', '.*?', '.*'),
        (487, 'multiline comments', 're.DOTALL', '0'),
        (487, 'comments', '(<!--.*?-->)', '((?!))'),
        (487, 'tags', '[^>]*', '.*'),
        (487, 'text', '[^<]+', '[^<>]+'),
        (488, 'capture', 'group(3)', 'group(2)'),
        (489, 'spacing', "''", "' '"),
    ],
    'remap': [
        (38, 'offset', 'n - inMin', 'n'),
        (38, 'width', 'inMax - inMin', 'inMax'),
        (38, 'fraction', '(n - inMin) / (inMax - inMin)', '(n - inMin) / Math.max(1, inMax - inMin)'),
        (39, 'orientation', 'outMin, outMax', 'Math.min(outMin, outMax), Math.max(outMin, outMax)'),
        (39, 'orientation', 'outMin, outMax', 'outMin, Math.max(outMin, outMax)'),
        (39, 'clamping', 'lerp(outMin, outMax, interpolation)', 'outMin + (outMax - outMin) * interpolation'),
    ],
}

GO = """
package middleware
import ("testing"; "os"; "encoding/json"; "context"; "net/http"; "net/url"; "github.com/go-chi/chi/v5")
func TestProbe(t *testing.T) {
    data, err := os.ReadFile("../inputs.json")
    var args [][3]string
    if err != nil || json.Unmarshal(data, &args) != nil { t.Fatal("inputs") }
    // A missing continuation is JSON null. Preserve one slot per input.
    results := make([]*string, len(args))
    for i, a := range args {
        c := chi.NewRouteContext()
        c.RoutePath = a[0]
        r := &http.Request{URL:&url.URL{RawPath:a[1], Path:a[2]}}
        CleanPath(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request){
            if results[i] != nil { t.Fatal("multiple next calls") }
            value := chi.RouteContext(req.Context()).RoutePath
            results[i] = &value
        })).ServeHTTP(nil, r.WithContext(context.WithValue(context.Background(), chi.RouteCtxKey, c)))
    }
    out, err := json.Marshal(results)
    if err != nil || os.WriteFile("../outputs.json", out, 0600) != nil { t.Fatal("outputs") }
}
"""
TS = """
import { readFileSync, writeFileSync } from 'node:fs'
it('probe', () => {
  const args = JSON.parse(readFileSync('inputs.json', 'utf8'))
  writeFileSync('outputs.json', JSON.stringify(args.map(a => remap(...a))))
})
"""


def measure(root, entry, source, inputs):
    if entry == 'simple_html_strip':
        fn, = [f for f in ast.parse(source).body if isinstance(f, ast.FunctionDef) and f.name == entry]
        scope = {'re': re}
        exec(compile(ast.Module(body=[fn], type_ignores=[]), 'pinned.py', 'exec'), scope)
        test = doctest.DocTestParser().get_doctest(ast.get_docstring(fn), scope, entry, 'pinned.py', 0)
        failed, count = doctest.DocTestRunner().run(test, out=lambda _: None)
        if count != 4:
            raise ValueError(count)
        return failed, [scope[entry](*args) for args in inputs]

    output = root / 'outputs.json'
    output.unlink(missing_ok=True)
    if entry == 'CleanPath':
        proc = checked_run(['go', 'test', '-json', '-count=1', './middleware'], root,
                           dict(GOWORK='off', GOPROXY='off', GOTOOLCHAIN='local', GOENV='off'))
        events = [json.loads(line) for line in proc.stdout.splitlines()]
        statuses = {e['Test']: e['Action'] for e in events if 'Test' in e and e['Action'] in ('pass', 'fail')}
        if statuses.get('TestProbe') != 'pass' or 'TestCleanPath' not in statuses:
            raise RuntimeError(proc.stderr[-500:] + proc.stdout[-600:])
        failed = int(statuses['TestCleanPath'] == 'fail')
    else:
        proc = checked_run(['node_modules/.bin/vitest', 'run', 'src/math.test.ts', '--reporter=json'], root, {})
        cases = json.loads(proc.stdout)['testResults'][0]['assertionResults']
        statuses = {c['title']: c['status'] for c in cases}
        if (set(statuses) != {'sum', 'lerp', 'remap', 'probe'} or statuses['probe'] != 'passed'
                or not set(statuses.values()) <= {'passed', 'failed'}):
            raise ValueError(statuses)
        failed = list(statuses.values()).count('failed')
    if bool(failed) != bool(proc.returncode):
        raise ValueError('Runner status mismatch')
    return failed, json.loads(output.read_text())


def observe(parent, project, inputs, edits=EDITS):
    entry = project['entry']
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        prepare(root, project, parent)
        path = root / next(iter(project['files']))
        source = path.read_text()
        (root / 'inputs.json').write_text(json.dumps(inputs))
        if entry == 'CleanPath':
            for file in ('chain.go', 'chi.go', 'context.go', 'mux.go', 'tree.go'):
                (root / file).write_bytes(subprocess.check_output(
                    ['git', 'show', project['commit'] + ':' + file], cwd=Path(parent) / 'chi'))
            (root / 'middleware/probe_test.go').write_text(GO)
        if entry == 'remap':
            (root / 'node_modules').symlink_to(Path(os.environ['BROOKS_NODE_MODULES']).resolve())
            with (root / 'src/math.test.ts').open('a') as test:
                test.write(TS)
        failed, baseline = measure(root, entry, source, inputs)
        if failed or len(baseline) != len(inputs):
            raise ValueError('Bad baseline')
        rows = []
        for line, group, before, after in edits[entry]:
            lines = source.splitlines(keepends=True)
            if lines[line - 1].count(before) != 1:
                raise ValueError(before)
            lines[line - 1] = lines[line - 1].replace(before, after)
            changed = ''.join(lines)
            path.write_text(changed)
            failed, outputs = measure(root, entry, changed, inputs)
            delta = {i: y for i, (x, y) in enumerate(zip(baseline, outputs, strict=True)) if x != y}
            rows.append(dict(group=group, line=line, change=f'{before} -> {after}',
                             replacement=lines[line - 1].strip(), failures=failed, delta=delta))
        return dict(inputs=inputs, baseline=baseline, rows=rows)


if __name__ == '__main__':
    projects = json.loads((Path(__file__).resolve().parents[1] / 'evals/codex/semantic94-projects.json').read_text())
    print(json.dumps([observe(sys.argv[1], p, x) for p, x in zip(projects, json.load(sys.stdin), strict=True)]))
