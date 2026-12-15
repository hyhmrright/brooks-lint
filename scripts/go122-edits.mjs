// Curated mutations only. Report text never enters the compiler.
import { join } from 'node:path';
import { execute as round } from './gate115-execute.mjs';
import { execute as between } from './gate116-execute.mjs';
import { execute as multiply } from './gate118-execute.mjs';

const product = 'int64(x)*int64(y)';
export const edits = [
  [
    [0, 'math.IsNaN(input)', ['math.IsNaN(input) && places == 2']],
    [3, 'nil', ['map[bool]error{true: NaNErr}[places < 0]',
      'func() error { if places == -1 { return NaNErr }; return nil }()']],
  ],
  [
    [0, 'now.After(beginTime)', ['!now.Equal(beginTime)', 'now.After(beginTime.AddDate(-1, 0, 0))']],
    [1, 'now.Before(endTime)', ['!now.Equal(endTime)', 'now.Before(endTime.AddDate(1, 0, 0))']],
  ],
  [
    [0, '1<<5', ['1<<5 + (' + product + '>>63 & 31)']],
    [2, 'int64(x)', ['int64(x&^2)', '(int64(x)&^2)']],
    [2, 'int64(y)', ['(int64(y)&^1)']],
  ],
];

export function measure(root) {
  return [round, between, multiply].map((execute, i) => {
    const parent = join(root, ['gate115','gate116','gate118'][i]);
    const rows = execute(parent, 0, edits[i].map(([,from,to]) => [from,to])).rows;
    const duties = edits[i].flatMap(([d,,choices]) => choices.map(() => d));
    return rows.map((row,j) => ({...row, d:duties[j]}));
  });
}

export function checkBuildFailures(root) {
  for (const [,from] of edits[1]) {
    const unused = from.includes('beginTime') ? 'beginTime' : 'endTime';
    try {
      between(join(root,'gate116'), 0, [[from,['true']]]);
    } catch (err) {
      if (err.status === 1 && err.stderr?.includes('declared and not used: ' + unused)) continue;
      throw err;
    }
    throw Error('Unexpected build success for ' + from);
  }
}
