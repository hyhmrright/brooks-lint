// Operate only on the single-line forms recognized below. Keep a separate
// edit for each occurrence, even on the same source line.
export function mutations(source, followup = false) {
  const edits = new Map();
  source.split('\n').forEach((text, index) => {
    const promise = text.trim(), line = index + 1;
    if (!promise || promise.startsWith('//')) return;
    function change(start, size, value, rule) {
      const replacement = promise.slice(0, start) + value + promise.slice(start + size);
      const key = line + ': ' + replacement;
      if (replacement !== promise) edits.set(key, { line, promise, replacement, change: key, group: line + ':' + rule });
    }
    function swap(before, after, rule) {
      if (promise.split(before).length === 2) change(promise.indexOf(before), before.length, after, rule);
    }
    // Exploratory rules derived after opening the first reports. Keep
    // their observations out of the primary variant inventory.
    if (followup) {
      swap('/\\\\/g', '/(?<=.)\\\\/g', 'leading');
      swap('/\\\\/g', '/\\\\(?=.)/g', 'trailing');
      swap('[/\\\\]+', '\\/+|\\\\+', 'mixed runs');
      const returned = /return \w+;$/.exec(promise);
      if (returned) swap(returned[0], "return '';", 'empty result');
      const minimum = /Math\.min\((\w+), (\w+\.length)\)/.exec(promise);
      if (minimum) {
        const [, acc, size] = minimum;
        swap(minimum[0], acc + ' === Number.POSITIVE_INFINITY ? ' + size + ' : ' + acc, 'first');
        swap(minimum[0], 'Math.min(' + acc + ', ' + size + ' || ' + acc + ')', 'zero');
      }
      for (const m of promise.matchAll(/\b\w+ > (\d+)\b/g)) {
        swap(m[0], m[0].replace(m[1], String(Number(m[1]) + 1)), 'higher cutoff');
      }
      const pair = /(\w+)\.slice\(0, 2\) === '(\\\\)\2'/.exec(promise);
      if (pair) for (const i of [0, 1]) swap(pair[0], pair[1] + '[' + i + "] === '" + pair[2] + "'", 'pair ' + i);
      return;
    }
    if (/\.(?:match|replace|split)\(\//.test(promise)) {
      for (const m of promise.matchAll(/\/([gm]+)(?=[,)])/g)) {
        for (const flag of m[1]) change(m.index + 1 + m[1].indexOf(flag), 1, '', 'flag ' + flag);
      }
      swap('/^', '/', 'start anchor');
      swap('$/', '/', 'end anchor');
      swap(']+/', ']/', 'runs');
      swap(']*(?=', ']+(?=', 'zero indent');
      swap('(?=\\S)', '', 'blank lines');
      swap('/\\\\/g', '/\\\\+/g', 'runs');
      for (const m of promise.matchAll(/\[ (?:\\t)\]|\\r\?/g)) {
        for (const value of m[0] === '\\r?' ? ['', '\\r'] : [' ', '\\t', '\\s']) {
          change(m.index, m[0].length, value, 'class ' + m.index);
        }
      }
      swap('[/\\\\]', '[/]', 'backslash');
      swap('[/\\\\]', '[\\\\]', 'slash');
      swap('[/\\\\]', '[ /\\\\]', 'space');
    }
    if (promise.includes('new RegExp(')) {
      for (const flag of ['g', 'm']) swap("'gm'", "'" + flag + "'", 'flag ' + (flag === 'g' ? 'm' : 'g'));
    }
    const prefix = /\.startsWith\('((?:\\\\|[^'\\])+)'[)]/.exec(promise);
    if (prefix) {
      swap('.startsWith(', '.includes(', 'anchor');
      const units = prefix[1].match(/\\\\|./g);
      for (let i = 1; i < units.length; i++) swap(prefix[0], ".startsWith('" + units.slice(0, i).join('') + "')", 'prefix ' + i);
    }
    for (const m of promise.matchAll(/\b\w+(?:\[\d+\])? === '(?:\\\\|[^'\\])+'/g)) {
      for (const value of ['true', 'false']) change(m.index, m[0].length, value, 'guard ' + m.index);
    }
    for (const m of promise.matchAll(/\b\w+ (?:>|<=) \d+\b/g)) {
      change(m.index, m[0].length, m[0].replace(/<=|>/, op => op === '>' ? '>=' : '<'), 'boundary');
    }
    swap('!== false', '=== undefined', 'option');
    swap('!== false', '!== true', 'option');
    swap('Math.min(', 'Math.max(', 'minimum');
    swap('.slice(2)', '.slice(1)', 'slice');
  });
  return [...edits.values()];
}

export function domain(entry, followup = false) {
  const result = [];
  if (entry === 'dedent and stripIndent') {
    const margins = ['', ' ', '\t', '\n', '\r\n', ' \n', '\t\r\n', '\n\n', '\r', '\u00a0', '\u00a0\n', '\n\u00a0'];
    for (const fn of ['dedent', 'stripIndent']) {
      for (const left of margins) for (const right of margins) {
        for (const body of ['', 'x', ' x\n  y', 'x\n\ty', ' x\nz']) result.push([fn, left + body + right]);
      }
    }
  } else {
    const heads = ['', 'a', '/', '\\', '\\\\', '\\\\?', '\\\\.', '\\\\?\\', '\\\\.\\', 'x\\\\?\\', '\\\\x\\', 'C:'];
    if (followup) heads.push('\\x?\\', 'x\\?\\', '\\/.\\', '/\\?\\');
    for (const head of heads) for (const body of ['', 'a', 'a b', 'a\\b', 'a//b', 'a\\\\b', 'a/\\b']) {
      for (const tail of ['', '/', '\\', '//']) {
        result.push([head + body + tail]);
        if (entry === 'normalize') result.push([head + body + tail, true], [head + body + tail, false]);
      }
    }
  }
  return unique(result);
}

export const unique = inputs => [...new Set(inputs.map(x => JSON.stringify(x)))].map(s => JSON.parse(s));
