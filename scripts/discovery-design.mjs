import { load, prompt } from './equivalence-panel.mjs';

export const scopes = [
  { ...load('grammar95-projects', 'c2e5baf45429548df30f541c630322f21b66d3a71bd114cb97122f205a1449e1')[0], includeHelpers: true },
  load('grammar95-paired-projects', '074e99a738a92121974f9bfa24c40f4c1e182ace22cf9cc58926287a3eef0b16')[0],
  load('semantic94-projects', 'ab8bed7df97aa4762c4a40d527c949c689e421da19ad0947cc4a4cb0acdb6fa0')[0],
];

export function request(project) {
  return strategy(project, 'Before considering call-site substitutions, walk each internal decision.');
}

export function entryFirst(project) {
  return strategy(project,
    'Start at the public entry before descending into helpers. Trace each return and each call arm independently. ' +
    'For each argument consider changes to ordering, precision, sign and normalization, including whether preserving a difference loses other information. ' +
    'Check both directions and fractional values where allowed. Record surviving entry changes before walking internal decisions.');
}

function strategy(project, order) {
  return prompt(project) +
    ' Include reachable helpers in the named scope. ' + order +
    ' Toggle one comparison at equality, omit one update or disable one conjunct at a time.' +
    ' Work backwards from a changed observable result, including cases where a later branch or retry exposes a local change.' +
    ' For repeated comparisons on one line use a unique fragment including its operand.' +
    ' In the Test Suite Map, for each surviving example write a separate line starting with Probe O<number> followed by one inline JSON code span.' +
    ' Carry each independently actionable gap into a scored finding, even if already in the map.' +
    ' Use the same JSON order everywhere: arguments array, actual original output, actual mutant output, literal source substring, replacement.' +
    ' Use JSON numbers for numeric outputs. Never write placeholder strings. Omit unsupported examples and mark uncertainty explicitly.';
}

// Separate characterization experiment. This is a maintainer-supplied
// regression contract, never a claim about the upstream public API.
export function preservation(project) {
  return request(project) +
    ' For this separate characterization study, the maintainer requires exact preservation of the pinned implementation’s observable numeric results on the stated domain, including reachable helpers.' +
    ' Treat this as the regression contract. Do not attribute this stronger requirement to upstream API documentation.';
}
