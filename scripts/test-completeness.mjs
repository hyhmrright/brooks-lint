// The full lane pins TAP for node:test and uses unittest's stderr summary.
export function requireComplete(runner, summary) {
  const complete = runner === 'node'
    ? /^# tests [1-9]\d*$/m.test(summary) && /^# skipped 0$/m.test(summary)
    : /^Ran [1-9]\d* tests? in /m.test(summary) && summary.trimEnd().endsWith('\nOK');
  if (!complete) throw new Error(runner + ' tests skipped or missing completion summary');
}
