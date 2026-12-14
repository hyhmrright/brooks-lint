import { unique } from './text-probes.mjs';

// Restrict the operators to simple literals and flat conjunctions.
export function generate(source, first = 1, last = Infinity) {
  const rows = [], inputs = [];
  source.split('\n').forEach((text, i) => {
    const line = i + 1, promise = text.trim();
    if (line < first || line > last) return;
    function edit(from, to, duty) {
      if (promise.split(from).length !== 2) return;
      const replacement = promise.replace(from, () => to);
      rows.push({ line, promise, replacement, group: line + ':' + duty, change: line + ': ' + replacement });
    }
    const literal = /^\w+\s*=\s*(".*")$/.exec(promise);
    if (literal) {
      let chars;
      try { chars = JSON.parse(literal[1]); } catch { return; }
      for (const c of new Set(chars)) {
        edit(literal[1], JSON.stringify(chars.replaceAll(c, '')), 'character ' + JSON.stringify(c));
        for (const word of [c, c + 'a', 'a' + c, c.repeat(2), 'a' + c + 'b', c + ' x']) {
          inputs.push([word], ['first', word]);
        }
      }
    }
    const pattern = /re\.compile\("\[\^([a-zA-Z0-9_.-]+)\]"/.exec(promise);
    if (pattern) {
      const body = pattern[1];
      for (const match of body.matchAll(/[a-zA-Z0-9]-[a-zA-Z0-9]|./g)) {
        const token = match[0];
        if (token !== body) edit(body, body.slice(0, match.index) + body.slice(match.index + token.length), 'allow ' + token);
        for (const c of token) inputs.push([c], ['x' + c + 'y', '_']);
      }
      edit('^', '', 'negation');
      edit(']', ']+', 'runs');
      for (const c of ['!', 'あ', 'é', '٣', '/', ' ', '\t']) {
        for (const word of [c + 'x', 'x' + c, 'a' + c.repeat(2) + 'b', c + 'x' + c]) {
          inputs.push([word], [word, '_'], [word, 'XY']);
        }
      }
    }
    const sub = /\.sub\((\w+), (\w+\(\w+\))\)$/.exec(promise);
    if (sub) {
      edit(sub[1], '""', 'replacement');
      edit(sub[0], sub[0].slice(0, -1) + ', count=1)', 'occurrences');
    }
    const condition = /^if \((.+)\) \{$/.exec(promise)?.[1];
    if (condition?.includes(' && ') && !condition.includes('||') && !/\([^)]*&&/.test(condition)) {
      const terms = condition.split(' && ');
      terms.forEach((term, j) => {
        edit(condition, terms.filter((_, k) => j !== k).join(' && '), term);
        if (term.includes('!==')) edit(term, term.replace('!==', '==='), term);
      });
      for (const base of ['', '/', '/a', '/a/', '/a/b', 'x']) {
        for (const prefix of ['', '/', 'x', base, base + 'x', 'x' + base]) {
          for (const suffix of ['', '/', '//', '/x']) inputs.push([prefix + suffix, base]);
        }
      }
    }
    if (promise.includes('.slice(0, -1)')) {
      edit('-1', '-2', 'suffix length');
      edit('.slice(0, -1)', ".replace(/\\/+$/, '')", 'suffix length');
      edit('.slice(0, -1)', '', 'suffix length');
    }
  });
  return { rows, inputs: unique(inputs) };
}
