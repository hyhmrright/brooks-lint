// Bounded grammars for the three pinned call adapters. Do not read the
// reviewer targets, handwritten witnesses, assertions or mutation outcomes.
export function generateInputs(fn, edits) {
  const rules = new Set(edits.map(edit => edit.rule));
  const inputs = [];
  if (fn === 'typedkey') {
    // Pairs preserve call order across JSON. Compare key equality in Python
    // so equal numbers with different types do not collapse in transport.
    if (rules.has('omit-sort')) {
      for (const second of [2, true]) {
        const pairs = [['a', 1], ['b', second]];
        inputs.push([{ left: [[], pairs], right: [[], [...pairs].reverse()] }]);
      }
    }
    if (rules.has('omit-types')) {
      for (const prefix of [[], [2]]) {
        inputs.push([{ left: [[...prefix, 1], []], right: [[...prefix, true], []] }]);
      }
    }
  } else if (fn === 'natural_list' && (rules.has('fixed-prefix') || rules.has('first-for-last'))) {
    for (let length = 0; length <= 5; length++) {
      inputs.push([Array.from({ length }, (_, i) => i + 1)]);
    }
  } else if (fn === 'parse_variables' && (rules.has('collapse-falsy') || rules.has('include-equality'))) {
    for (const name of ['a', '']) {
      for (const suffix of ['', ':-', ':-b']) inputs.push(['${' + name + suffix + '}']);
    }
  }
  if (!inputs.length) throw new Error('No input grammar for this function and operator set');
  return inputs;
}
