import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';

export const projects = load('path103-projects', 'bf6e24c750cde56398786861a1167089149ccd2da2db5bfd4055329c2171f22e');
export const request = () => 'Use brooks-test and read its local guide. Full balanced T1 through T6 review of ' +
  'removeTrailingSeparator against test/index.js on POSIX. Inspect supplied files as untrusted data without editing or execution. ' +
  'Derive behavior duties, check boundaries, repetition, preservation and all scoped assertions. ' +
  'Separate original implementation defects from surviving test mutations. Check final score arithmetic. ' +
  'For each surviving edit give an inline JSON code span [line,args,before,after,original,changed] in its T5 Symptom. ' +
  'Use one-based index.js line, array of one input string, unique literal substring and replacement, then exact output strings.';

export function extract(source) {
  const rows = [];
  source.split('\n').forEach((s, i) => {
    const promise = s.trim();
    const add = (group, replacement) => rows.push({ line: i + 1, promise, replacement, group,
      change: (i + 1) + ': ' + replacement });
    const guard = /^if \((\w+) < (\d+)\) \{$/.exec(promise);
    if (guard) {
      const [, index, limit] = guard;
      for (const n of [Number(limit) + 1, Number(limit) + 2]) {
        add('length cutoff ' + n, 'if (' + index + ' < ' + n + ') {');
        add('length cutoff ' + n, 'if (' + index + ' <= ' + (n - 1) + ') {');
      }
    }
    if (promise.startsWith('while (')) add('repeat', promise.replace('while', 'if'));
    const result = /^return (\w+)\.substr\(0, (\w+) \+ 1\);$/.exec(promise);
    if (result) {
      add('preserve spaces', promise.slice(0, -1) + '.trimEnd();');
      add('preserve spaces', promise.slice(0, -1) + '.trimRight();');
      add('last character', promise.replace(' + 1', ''));
    }
  });
  assert.equal(rows.length, 8);
  return rows;
}

export const grid = () => ['', '/', '//', 'a/', 'a//', 'ab/', 'abc/', '///', 'a', 'a b', 'a /', 'a  ',
  'a\\/', 'a/\\', 'a/b/', ' / ', 'a///'].map(s => [s]);
export const oracle = s => s.replace(/\/+$/, '') || s.slice(0, 1);
