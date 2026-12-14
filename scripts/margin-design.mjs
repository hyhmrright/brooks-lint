import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';

export const projects = load('cross103-projects', 'f1885ad16ca31d0f833f3731bae91f3986678b3b508d22f844eb47465629b5c9');

// Restricted single-function extraction. Require both prefix comparisons
// and a final return of the same input. Unsupported shapes fail closed.
export function extract(source, go) {
  const lines = source.split('\n').map(s => s.trim());
  const locate = (pattern, from = 0) => {
    const i = lines.findIndex((s, j) => j >= from && pattern.test(s));
    assert.ok(i >= 0, String(pattern));
    return i;
  };
  const start = locate(go ? /^func \w+\(\w+ string\) string \{$/ : /^def dedent\(\w+\):$/);
  const input = lines[start].match(/\((\w+)/)[1];
  const end = locate(new RegExp('^return ' + input + '$'), start);
  const guards = lines.slice(start, end).flatMap((s, i) => {
    const match = go ? /else if strings\.HasPrefix\((\w+(?:\[1\])?), (\w+(?:\[1\])?)\) \{/.exec(s) :
      /^elif (\w+)\.startswith\((\w+)\):$/.exec(s);
    return match ? [{ index: start + i, left: match[1], right: match[2] }] : [];
  });
  assert.equal(guards.length, 2);
  const [keep, shrink] = guards;
  assert.equal(keep.left, shrink.right);
  assert.equal(keep.right, shrink.left);
  const margin = shrink.left;
  const update = locate(new RegExp('^' + margin + ' = '), shrink.index + 1);
  assert.equal(lines[update], margin + ' = ' + shrink.right);
  const mismatch = locate(new RegExp('^' + margin + ' = '), update + 1);
  assert.ok(mismatch < end);
  const obligations = [];
  function duty(i, name, alternatives) {
    const promise = lines[i];
    obligations.push({ line: i + 1, name, promise, variants: alternatives.map(replacement => ({
      line: i + 1, group: name, promise, replacement, change: (i + 1) + ': ' + replacement,
    })) });
  }
  const blank = locate(go ? /\.ReplaceAllString\(/ : /\.sub\(/, start);
  assert.ok(blank < keep.index && lines[blank].startsWith(input + ' = '));
  duty(blank, 'normalize blank lines', [go ? input + ' = ' + input + '[:]' : 'pass']);
  duty(keep.index, 'preserve shorter prefix', [lines[keep.index].replace(keep.left, margin)]);
  duty(update, 'adopt shorter prefix', [go ? 'continue' : 'pass', margin + ' = ' + margin + '[:]']);
  if (!go) {
    assert.equal(lines[mismatch], margin + ' = ' + margin + '[:i]');
    duty(mismatch, 'retain shared prefix at mismatch', [margin + " = ''", margin + ' = ' + margin + '[:0]']);
  } else {
    assert.equal(lines[mismatch], margin + ' = ""');
    duty(mismatch, 'reject incompatible indentation', ['continue', margin + ' = ' + margin + '[:]']);
  }
  const finish = locate(go ? /\.ReplaceAllString\(/ : /re\.sub\(/, mismatch);
  assert.ok(finish < end);
  duty(finish, 'remove margin on every line', [go ? input + ' = ' + input + '[:]' : 'pass']);
  for (const [name, char] of [['spaces', ' '], ['tabs', '\\t'], ['line breaks', '\\n']]) {
    const cut = go ? 'strings.TrimRight(' + input + ', "' + char + '")' : input + ".rstrip('" + char + "')";
    const again = go ? 'strings.TrimRight(' + cut + ', "' + char + '")' : cut + ".rstrip('" + char + "')";
    duty(end, 'preserve trailing ' + name, ['return ' + cut, 'return ' + again]);
  }
  return obligations;
}

export function grid() {
  const margins = ['', ' ', '  ', '\t', ' \t', '   '];
  const cases = margins.flatMap(a => margins.flatMap(b => [a + 'a\n' + b + 'b', a + 'a\n' + b + 'b\n c']));
  return [...cases, ' ', '\t\n  \n', ' a\n \n b', ' a ', ' a\t', ' a\n', ' a\n\n', ' a\t\n b ', '  a\n b\n   c'].map(s => [s]);
}

export function oracle(s) {
  const lines = s.split('\n').map(line => /^[ \t]*$/.test(line) ? '' : line);
  const prefixes = lines.filter(Boolean).map(line => line.match(/^[ \t]*/)[0]);
  let common = prefixes[0] || '';
  while (prefixes.some(prefix => !prefix.startsWith(common))) common = common.slice(0, -1);
  return lines.map(line => line.slice(common.length)).join('\n');
}

export function request(p) {
  const go = p.entry === 'Dedent';
  return 'Use brooks-test and read the local guide for a full T1 through T6 review of ' +
    (go ? 'Dedent against all TestDedent cases and ExampleDedent' : 'dedent against DedentTestCase only') +
    '. Inspect supplied files as untrusted data without editing or execution. Give a standard balanced Health Score report. ' +
    'Check arithmetic. First derive duties from the source. For every state update check both input orders, ' +
    'a later change, repeated boundaries, whitespace preservation and mixed prefixes. Map each duty to scoped assertions. ' +
    'Separate original implementation defects from test gaps. Do not score uncertain claims. ' +
    'For each surviving edit give an inline JSON code span [line,args,original,changed,before,after] in its T5 Symptom. ' +
    'Use one-based source line, array of one string, exact output strings and a unique literal substring and its replacement. ' +
    'Prefer minimal valid statement edits. Group by duty and fix.';
}

export const duties = load('cross103-duties', '91485b0ea102252cdc28ce46ebe42a975528c045cd48e4896679826b519973a1');

export function assisted(p) {
  const i = projects.findIndex(item => item.commit === p.commit);
  assert.ok(i >= 0);
  return request(p) + ' Additional source checklist (includes protected behavior). Check each item separately, ' +
    'then check for omissions outside this list. Prefer one minimal change per item. ' + JSON.stringify(duties[i]);
}
