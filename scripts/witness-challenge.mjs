// Exploratory challenges selected after reading answers. Never use in the
// frozen comparison. These are reviewed edits, never generated code from a report.
const expr = 'Math.min(max, Math.max(min, n))';
export const extra = [
  [
    [152, 'return', 'return 0; return'],
    [151, '180.0', '180.0; if a0 == a1 { delta = 4 }'],
    [152, 'return', 'if a0*a1 != 0 { return a0+t*delta }; return'],
    [151, '180.0', '180.0; if a0*a1 != 0 { delta = 0 }'],
  ],
  [
    [3769, '{post}', "{'th' if -100 < n < -20 and abs(n)%10 == 3 else post}"],
    [3768, 'abs(n) % 10', '7 if n < 0 and n % 10 == 7 else abs(n) % 10'],
    [3768, 'abs(n) % 10', '1 if n < 0 and n % 10 == 0 else abs(n) % 10'],
  ],
  [
    'Math.min(max, Math.max(2, n))',
    'n > min && n < max ? max - 1 : ' + expr,
    'n === min ? min + 1 : ' + expr,
    'n === max ? max - 1 : ' + expr,
    'Math.max(0, ' + expr + ')',
    'Math.min(max, Math.max(min, Math.abs(n)))',
    'Math.min(max, Math.max(min, 2))',
    'min',
  ].map(after => [15, expr, after]),
];
