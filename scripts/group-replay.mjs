import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects } from './group-design.mjs';

// Only run reviewed edits on pinned snapshots. Report text can add data inputs.
export function scrub(source, tests, helpers, inputs) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-scrub-'));
  try {
    const body = source.slice(source.indexOf('func Scrub('), source.indexOf('// WordSplit'));
    const suite = tests.slice(tests.indexOf('func TestScrub('), tests.indexOf('func TestWordSplit('));
    writeFileSync(join(cwd, 'inputs.json'), JSON.stringify(inputs));
    writeFileSync(join(cwd, 'util_test.go'), helpers);
    writeFileSync(join(cwd, 'probe_test.go'), `package xstrings
import ("strings";"unicode/utf8";"testing";"os";"encoding/json";"fmt")
type stringBuilder = strings.Builder
${body}
${suite}
func TestProbe(t *testing.T) {
  var inputs [][2]string
  b, err := os.ReadFile("inputs.json")
  if err != nil || json.Unmarshal(b, &inputs) != nil { t.Fatal("inputs") }
  out := []string{}
  for _, a := range inputs { out = append(out, Scrub(a[0], a[1])) }
  data, err := json.Marshal(out)
  if err != nil { t.Fatal(err) }
  fmt.Println("OUTPUT", string(data))
}`);
    const { status, stdout, stderr } = spawnSync('go',
      ['test', '-v', '-count=1', 'probe_test.go', 'util_test.go'],
      { cwd, encoding: 'utf8', timeout: 60000, env: { ...process.env, GOWORK: 'off', GOFLAGS: '' } });
    const failures = Number(stdout.includes('--- FAIL: TestScrub'));
    assert.equal(status, failures, stdout + stderr);
    assert.match(stdout, /--- PASS: TestProbe/);
    assert.match(stdout, /case fails|--- PASS: TestScrub/);
    return { failures, outputs: JSON.parse(stdout.match(/^OUTPUT (.+)$/m)[1]) };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

export function entities(source, tests, inputs) {
  let count = 0, failures = 0;
  const context = { test: (_, run) => run({ is(a, b) { count++; if (a !== b) failures++; } }) };
  runInNewContext(source.replaceAll('export ', '') + '\n' + tests.replace(/^import .*$/gm, ''),
    context, { timeout: 2000 });
  assert.equal(count, 21);
  return { failures, outputs: inputs.map(([s]) => context.htmlUnescape(s)) };
}

function variants(source, go) {
  const lines = source.split('\n');
  const rows = [];
  function edit(line, before, after, group) {
    const promise = lines[line - 1].trim();
    assert.equal(promise.split(before).length, 2);
    const replacement = promise.replace(before, () => after);
    rows.push({ line, promise, replacement, group, change: line + ': ' + replacement });
  }
  if (go) {
    for (const line of [168, 180]) {
      edit(line, 'repl', '""', 'omit replacement');
      // Follow-up control inspired by early reports, excluded from blind recall.
      edit(line, 'buf.WriteString(repl)', 'if len(repl) > 0 { buf.WriteString(repl[:1]) }', 'follow-up');
      edit(line, 'repl', 'strings.TrimSpace(repl)', 'follow-up');
      edit(line, 'repl', 'strings.TrimSuffix(repl, "!")', 'replacement fidelity');
    }
    edit(174, 'pos += size', 'pos++', 'byte offsets');
    edit(158, '!hasError', 'true', 'coalescing');
  } else {
    for (let line = 11; line <= 15; line++) {
      edit(line, '/g', '/', 'repeat entity');
      edit(line, '/g', '/gi', 'case sensitivity');
    }
    edit(13, '0?', '', 'leading zero');
    edit(13, '0?', '0', 'required zero');
  }
  return rows;
}

export function execute(parent, index, extra) {
  const go = index === 0;
  const [source, tests, helpers] = snapshot(parent, projects[index]).map(f => f.content);
  const grid = go ? ['a�b', 'a�', '界�b', '��', 'a�b�'].flatMap(s => ['!', 'ok!', '*', ' x '].map(r => [s, r])) :
    ['&gt;', '&lt;', '&#39;', '&quot;', '&amp;', '&#039;'].flatMap(s => [[s + s], [s.toUpperCase()]]);
  const inputs = [...grid, ...extra];
  const measure = code => go ? scrub(code, tests, helpers, inputs) : entities(code, tests, inputs);
  return measureEdits(source, inputs, grid.length, variants(source, go), measure);
}

export function measureEdits(source, inputs, budget, edits, measure) {
  const { outputs: baseline, failures } = measure(source);
  assert.equal(failures, 0);
  const rows = edits.map(edit => {
    const lines = source.split('\n');
    lines[edit.line - 1] = edit.replacement;
    const result = measure(lines.join('\n'));
    const delta = {};
    result.outputs.forEach((x, i) => { if (x !== baseline[i]) delta[i] = x; });
    return { ...edit, failures: result.failures, delta };
  });
  return { inputs, baseline, budget, rows };
}
