/** Local experiment on reviewed snapshots. Never load patches from a report. */
import { inventoryPanel, inventoryFollowup, basexFollowup } from './go-inventory.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { guardedProjects, transfer } from './go-transfer.mjs';
import { witnesses } from './go-witnesses.mjs';
import { followup, independent } from './go-independent.mjs';
import { fidelity } from './go-fidelity.mjs';
import { panel, snapshot } from './test-upstream-blind.mjs';

function unique(source, pattern) {
  const matches = [...source.matchAll(pattern)];
  assert.equal(matches.length, 1, String(pattern));
  return matches[0];
}

// Deliberately narrow operators for the pinned grammar. Generate every
// nonempty subset of the two fields that track progress within one line.
export function generate(source, file) {
  if (file === 'ftoa.go') {
    const [before, outer, inner, arg, limit] = unique(source,
      /return (stripTrailingZeros)\((stripTrailingDigits)\((strconv\.FormatFloat\([^)]*\)), (\w+)\)\)/g);
    return [
      ['trim-after-limit', before, `return ${inner}(${outer}(${arg}), ${limit})`, 'FtoaWithDigits(1.209, 2)', '1.2'],
      ['zero-limit', before, `if ${limit} == 0 { return ${outer}(${arg}) }; ${before}`, 'FtoaWithDigits(1.23, 0)', '1'],
    ];
  }
  assert.equal(file, 'indent.go');
  const [entry, receiver] = unique(source, /func \((\w+) \*indentWriter\) Write\(.*\) \{/g);
  const [advance, selector] = unique(source, /if (\w+\.sel) < .* \{\s*\1\+\+\s*\}/g);
  const resets = ['bol = true', 'off = 0'];
  const changes = [];
  for (let mask = 1; mask < 1 << resets.length; mask++) {
    const fields = resets.filter((_, i) => mask & (1 << i));
    const id = fields.map(f => f.split(' ')[0]).join('-');
    changes.push(['reset-' + id, entry, entry + fields.map(f => '\n\t' + receiver + '.' + f).join(''),
      'write("a", "b")', '>ab']);
  }
  for (const extra of ['', '\n\t' + receiver + '.bol = true']) {
    const replacement = entry + '\n\t' + selector + ' = 0' + extra;
    changes.push([extra ? 'reset-sel-bol' : 'reset-sel', entry, replacement, 'write("x\\n", "y")', '>x\n+y']);
    if (extra) changes.push(['reset-sel-bol-inline', entry, replacement, 'write("x", "y")', '>xy']);
  }
  changes.push(['repeat-last', advance, advance + ' else { ' + selector + ' = 0 }',
    'write("a\\nb\\nc")', '>a\n+b\n+c']);
  return changes;
}

const writer = `import "bytes"
func write(parts ...string) string {
  var b bytes.Buffer
  w := NewIndentWriter(&b, []byte(">"), []byte("+"))
  for _, p := range parts {
    if n, err := w.Write([]byte(p)); err != nil || n != len(p) { panic("write failed") }
  }
  return b.String()
}`;

export function suiteResult(result, names, expectedFailure) {
  const { error, signal, stderr, status, stdout } = result;
  assert.ifError(error);
  assert.ok(!signal && !stderr, stderr || signal);
  assert.equal(status, expectedFailure ? 1 : 0, stdout);
  const events = stdout.trim().split('\n').map(line => JSON.parse(line));
  const terminals = events.filter(e => e.Action !== 'output' && e.Action !== 'start' && e.Action !== 'run');
  assert.deepEqual(terminals.map(e => [e.Test, e.Action]), [
    ...names.map(name => [name, expectedFailure?.name === name ? 'fail' : 'pass']),
    [undefined, expectedFailure ? 'fail' : 'pass'],
  ]);
  assert.doesNotMatch(stdout, /panic:|fatal error:/);
  if (expectedFailure) {
    const { name, location, message } = expectedFailure;
    const lines = events.filter(e => e.Test === name && e.Action === 'output').map(e => e.Output.trimStart());
    // Dedent starts its assertion message with a newline, split by go test.
    assert.ok(names.includes(name) && lines.some((line, i) => message
      ? line.startsWith(location + ': ' + message)
      : line.trimEnd() === location + ':' && lines[i + 1]?.startsWith('expected ')), stdout);
  }
  return events;
}

// Reuse only the pinned Go distribution's vendored normalization sources.
// No module fetch, module cache or upstream build script is needed.
function installNormalization(cwd, put) {
  const root = execFileSync('go', ['env', 'GOROOT'], {
    cwd, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: cwd, GOENV: 'off', GOTOOLCHAIN: 'local' },
  }).trim();
  const files = [];
  for (const dir of ['transform', 'unicode/norm']) {
    const source = join(root, 'src/vendor/golang.org/x/text', dir);
    mkdirSync(join(cwd, dir), { recursive: true });
    for (const file of readdirSync(source).sort().filter(f => f.endsWith('.go'))) {
      files.push([dir + '/' + file, readFileSync(join(source, file), 'utf8')]);
    }
  }
  assert.equal(digest(JSON.stringify(files)), 'cc7516e3d97e0709f1e417d93d6d18ec0a0315f1d0a687b1d69478e6cb1cf009');
  put('go.mod', 'module golang.org/x/text\n\ngo 1.27\n');
  for (const [path, body] of files) put(path, body);
}

function measure(parent, project) {
  const files = snapshot(parent, project);
  const source = project.mutate ? files.find(f => f.path === project.mutate) : files[0];
  const rest = files.filter(f => f !== source);
  const tests = rest.filter(f => f.path.endsWith('_test.go'));
  const helpers = rest.filter(f => !tests.includes(f));
  const human = source.path === 'ftoa.go';
  const names = tests.flatMap(t => [...t.content.matchAll(/^func ((?:Test|Example)\w+)\(/gm)].map(m => m[1]));
  if (files[0].path === 'camel.go') {
    const cases = [...tests[0].content.matchAll(/name:\s+"([^"]+)"/g)].map(m => m[1].replaceAll(' ', '_'));
    assert.equal(cases.length, 6);
    for (const [i, name] of names.slice(2).entries()) {
      names.splice(names.indexOf(name), 0, ...cases.slice(i * 3, i * 3 + 3).map(c => name + '/' + c));
    }
  }
  // Go runs examples after the tests across all named files.
  names.sort((a, b) => Number(a.startsWith('Example')) - Number(b.startsWith('Example')));
  const control = project.failure ?? (human
    ? { name: 'TestFtoaWithDigits', location: 'common_test.go:14', message: "On 1.23, 0, expected '1', but got '1.23'" }
    : { name: 'TestIndentWriter', location: 'indent_test.go:114', message: 'mismatch ' });
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-go-'));
  try {
    const put = (name, body) => writeFileSync(join(cwd, name), body);
    if (project.normalization) {
      installNormalization(cwd, put);
      helpers.push({ path: 'normalize.go', content: 'package levenshtein\nimport "golang.org/x/text/unicode/norm"\nvar nfc = norm.NFC.String' });
      put('normalize.go', helpers.at(-1).content);
    }
    for (const f of [source, ...rest]) put(f.path, f.content);
    const run = files => spawnSync('go', ['test', '-json', '-count=1', source.path, ...helpers.map(f => f.path), ...files], {
      cwd, encoding: 'utf8', timeout: 120000,
      env: { PATH: process.env.PATH, HOME: cwd, GOENV: 'off', GOWORK: 'off', GOPROXY: 'off',
        GOTOOLCHAIN: 'local', CGO_ENABLED: '0', GOTELEMETRY: 'off' },
    });
    const suite = failure => suiteResult(run(tests.map(t => t.path)), names, failure);
    function witness(expression, setup = '') {
      put('probe_test.go', `package ${source.content.match(/^package (\w+)/m)[1]}
import ("testing"; "encoding/json"; "fmt"${expression.includes('h.EncodeToString(') ? '; h "encoding/hex"' : expression.includes('strings.Repeat(') ? '; "strings"' : ''})
${source.path === 'indent.go' ? writer : ''}
func TestWitness(t *testing.T) {
  ${setup}
  data, err := json.Marshal(${expression})
  if err != nil { t.Fatal(err) }
  fmt.Println("VALUE", string(data))
}`);
      const events = suiteResult(run(['probe_test.go']), ['TestWitness']);
      const values = events.filter(e => e.Test === 'TestWitness' && e.Output?.startsWith('VALUE '));
      assert.equal(values.length, 1);
      return JSON.parse(values[0].Output.slice(6));
    }
    suite();
    return (project.probes ?? generate(source.content, source.path)).map(([id, from, to, expression, expected, setup]) => {
      put(source.path, source.content);
      const baseline = witness(expression, setup);
      assert.equal(baseline, expected);
      assert.equal(source.content.split(from).length, 2);
      const mutant = source.content.replace(from, () => to);
      put(source.path, mutant);
      const changed = witness(expression, setup);
      const failure = id === project.control ? control : undefined;
      suite(failure);
      const row = { id, source: project.commit, testHash: digest(JSON.stringify(tests)), mutationHash: digest(mutant),
        patch: [from, to], ...(setup && { setup }), args: [expression], baselinePassed: true, baseline };
      if (changed === baseline) {
        assert.ok(!failure);
        return { ...row, outcome: 'current' };
      }
      return { ...row, changed, ...(failure ? { outcome: 'covered', assertion: failure.name + ' at ' + failure.location }
        : { outcome: 'escape' }) };
    });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const modes = new Map([
    ['--normalization', [{ ...fidelity[1], normalization: true, probes: [
      ['normalization', 'func ComputeDistance(a, b string) int {',
        'func ComputeDistance(a, b string) int { a, b = nfc(a), nfc(b)',
        'ComputeDistance("é", "e\\u0301")', 2],
    ] }]],
    ['--basex-followup', basexFollowup], ['--inventory-followup', inventoryFollowup(fidelity)], ['--inventory', inventoryPanel],
    ['--execute', panel(true).projects], ['--transfer', transfer], ['--guarded', guardedProjects()],
    ['--independent', [independent]], ['--followup', followup(fidelity)], ['--fidelity', fidelity], ['--witnesses', witnesses],
  ]);
  const projects = modes.get(process.argv[2]);
  assert.ok(process.argv.length === 4 && projects, 'Expected a probe mode and checkout parent');
  console.log(JSON.stringify(projects.flatMap(p => measure(process.argv[3], p)), null, 2));
}
