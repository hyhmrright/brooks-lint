// Retrospective mutations. Keep the frozen comparison independent. These
// reviewed rules run on pinned files only, never on report-supplied code.
export function challenges(sites) {
  const edits = [];
  for (const { id, kind, line, text } of sites) {
    const add = (family, after) => edits.push({ id, line, before: text, family, after });
    const unit = /^(seconds|minutes) == 1$/.exec(text);
    if (kind === 'If' && unit) {
      add('singular range', unit[1] + ' <= 2');
      add('exact singular', 'd.' + (unit[1] === 'seconds' ? 'Seconds' : 'Minutes') + '() == 1');
    }
    if (kind === 'If' && text.startsWith('hours < ')) add('raw cutoff', text.replace('hours', 'int(d.Hours())'));
    if (kind === 'Return' && text.includes('hours/24')) {
      add('truncate hours', text.replace('hours/24', 'int(d.Hours())/24'));
      const factors = text.match(/hours((?:\/\d+)+)/)[1].slice(1).split('/').map(Number);
      const divisor = factors.reduce((x, y) => x * y);
      add('round quotient', text.replace('hours/24', '(hours+' + divisor / 2 + ')/24'));
    }
    if (kind === 'Return' && text.includes('int(d.Hours())')) {
      add('round hours', text.replace('int(d.Hours())', 'int(d.Hours() + 0.5)'));
    }
    if (kind === 'And' && text === 'n >= 0') add('negative neighbor', 'n >= -1');
    if (kind === 'And' && text === 'mod > 0') add('unit modulus', 'mod > 1');
    if (kind === 'If' && text.startsWith('mod is not None and')) {
      add('empty loop', 'n >= 2 and ' + text);
    }
    if (kind === 'If' && text === 'mod') add('unit modulus', 'mod and mod > 1');
    if (kind === 'iterate' && text === 'range(2, n + 1)') add('minimum iteration', 'range(2, max(3, n + 1))');
    if (kind === 'AugAssign' && text.includes(' %= ')) {
      const [name, mod] = text.split(' %= ');
      add('zero residue', name + ' = (' + name + ' % ' + mod + ') or ' + mod);
    }
    if (kind === 'If' && text === 'equalFn(zero, input)') add('early return', text + ' || input === base');
    if (kind === 'Return' && text === 'return i;') add('count two', 'return i === 2 ? 1 : i;');
    if (kind === 'While' && text.includes('calculator.modulo(temp, base)')) {
      add('after first division', 'i === 0 ? ' + text + ' : Math.abs(temp) >= base');
    }
  }
  return edits;
}
