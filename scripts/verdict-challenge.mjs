// Exploratory only. These transformations were selected after inspecting
// reports. They never change the frozen comparison or its acceptance gate.
export function challenge(i, sites) {
  const rows = [], inputs = [];
  function add(line, before, after, behavior, witness) {
    rows.push([line, before, after, behavior, 'warning']);
    inputs.push(witness);
  }
  for (const { line, kind, text } of sites) {
    if (i === 0 && text === 'unit = "B"') add(line, text, text + '; value = 1', 'byte amount', [2]);
    if (i === 1 && kind === 'Return' && text.includes(' if ')) {
      for (const [name, args] of [['x', [0.5, 1]], ['lower', [3, 2.5]]]) {
        add(line, text, text.replaceAll(new RegExp('\\b' + name + '\\b', 'g'), 'int(' + name + ')'),
          'single bound fraction', args);
      }
      add(line, text, text.replaceAll('lower', 'abs(lower)'), 'negative single bound', [2, -1]);
    }
    if (i === 1 && text.startsWith('return max(min(')) {
      for (const [name, args] of [['upper', [2, -1, 0.5]], ['lower', [-1, 0.5, 1]]]) {
        add(line, name, 'int(' + name + ')', 'fractional bounds', args);
      }
      add(line, 'upper', 'abs(upper)', 'negative upper', [1, -3, -1]);
      add(line, 'lower', 'lower or x', 'zero lower', [-1, 0, 1]);
      add(line, text, 'return x if upper == lower else ' + text.slice(7), 'equal bounds', [2, 1, 1]);
      add(line, text, 'return min(x, upper) if 0 < lower < upper else ' + text.slice(7),
        'positive lower', [1, 2, 5]);
    }
    if (i === 2 && text.startsWith('return round(')) {
      const original = text.slice(7, -1);
      add(line, text, 'return !digits && degrees < 359.5 ? Math.floor(degrees) : ' + original + ';',
        'default rounding', [12.6]);
      add(line, text, 'return digits && degrees < 359.995 ? degrees : ' + original + ';',
        'fractional rounding', [12.346, 2]);
    }
  }
  return { rows, inputs };
}
