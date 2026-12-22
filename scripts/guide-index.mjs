import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const base = new URL('../skills/brooks-verify/', import.meta.url);
const profiles = [
  ['Field match', 'For a multi-file update'],
  ['bump2version', 'For bump2version'],
  ['tbump / bumpver and configured defaults', 'For the configured version updater'],
  ['Punch', 'For Punch', 2], ['rpl', 'For rpl', 2], ['sedeuce', 'For sedeuce', 2],
  ['pyupgrade and missing-input defaults', 'For pyupgrade'],
  ['ssort', 'For ssort', 6], ['reorder-python-imports', 'For reorder-python-imports', 6],
  ['autoflake', 'For autoflake', 6], ['isort', 'For isort', 6],
  ['Cookbook patch', 'For the pinned OpenAI Cookbook'],
  ['python-patch-ng', 'For python-patch-ng', 11],
  ['Hermes', 'For the pinned Hermes Agent'],
];

export function batchIndex(guide) {
  const lines = guide.split('\n');
  const starts = [...profiles.map(([, prefix]) => prefix), 'For the supported exported Bash worker']
    .map(prefix => {
      const hits = lines.flatMap((line, i) => line.startsWith(prefix) ? [i + 1] : []);
      if (hits.length !== 1) throw new Error('Missing or ambiguous profile: ' + prefix);
      return hits[0];
    });
  const range = i => starts[i] + '–' + (starts[i + 1] - 1);
  return [
    '# Batch contracts', '',
    'Read the indicated verify-guide.md lines together with Steps 1, 3 and 4.',
    'Inherit shared contract fields only. Use the selected profile’s own assumptions,',
    'arguments, dependencies, exit and version. Expand on uncertainty.', '',
    '| Profile | Lines |', '| --- | --- |',
    ...profiles.map(([name, , parent], i) => {
      if (starts[i] >= starts[i + 1]) throw new Error('Profile order: ' + name);
      const shared = parent === undefined ? '' : range(parent) + ', ';
      return '| ' + name + ' | ' + shared + range(i) + ' |';
    }), ''
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = batchIndex(readFileSync(new URL('verify-guide.md', base), 'utf8'));
  if (process.argv[2] === '--write') {
    const setup = new URL('../brooks-test/SKILL.md', base);
    const updated = testIndex(readFileSync(new URL('test-guide.md', setup), 'utf8'), readFileSync(setup, 'utf8'));
    writeFileSync(new URL('batch.md', base), output);
    writeFileSync(setup, updated);
    const numeric = new URL('numeric.md', setup);
    writeFileSync(numeric, numericIndex(readFileSync(new URL('test-guide.md', setup), 'utf8'),
      readFileSync(numeric, 'utf8')));
  } else process.stdout.write(output);
}

// Each anchor starts an independently selectable section. Shared rows can
// appear in more than one optional path. Keep the installed plan plain Markdown.
export function testIndex(guide, setup) {
  const lines = guide.trimEnd().split('\n');
  const sections = [
    ['# Test Quality', 'core'], ['**Numeric boundaries', 'numbers'],
    ['Within each obligation', 'core'], ['When the implementation accumulates', 'order'],
    ['For an exact set', 'strings'], ['Check each required postcondition', 'core'],
    ['Build the first pass', 'numbers guards'], ['**Final output check', 'core'],
    ['**Independent verification', 'verification'], ['If only an excerpt', 'core'],
    ['For requested comparisons', 'inventory'], ['Before scoring, build', 'core'],
    ['**Key compound', 'numbers guards'], ['Compare the required behavior', 'core'],
    ['**Check the entire rule', 'numbers'], ['**Reconcile by behavior', 'core']
  ];
  const starts = sections.map(([anchor]) => {
    const hits = lines.flatMap((line, i) => line.startsWith(anchor) ? [i + 1] : []);
    if (hits.length !== 1) throw new Error('Missing or ambiguous Test section: ' + anchor);
    return hits[0];
  });
  const ranges = key => sections.flatMap(([, keys], i) => {
    if (!keys.split(' ').includes(key)) return [];
    const end = starts[i + 1] ? starts[i + 1] - 1 : '$';
    if (end < starts[i]) throw new Error('Test section order: ' + keys);
    return [key === 'core' ? starts[i] + ',' + end + 'p' : starts[i] + '–' + end];
  }).join(key === 'core' ? ';' : ', ');
  const rows = { Numbers: 'numbers', Accumulation: 'order', Strings: 'strings',
    Guards: 'guards', Requested: 'verification', Fixed: 'inventory' };
  const core = /sed -n '[^']+' test-guide[.]md/;
  if (!core.test(setup)) throw new Error('Missing core Test route');
  let result = setup.replace(core, "sed -n '" + ranges('core') + "' test-guide.md");
  for (const [label, key] of Object.entries(rows)) {
    const pattern = new RegExp('^(\\| ' + label + '[^|]+\\| ).*', 'm');
    if (!pattern.test(result)) throw new Error('Missing Test route: ' + label);
    result = result.replace(pattern, (_, prefix) => prefix + ranges(key) + ' |');
  }
  return result;
}

export function numericIndex(guide, setup) {
  const lines = guide.split('\n');
  const anchor = prefix => {
    const hits = lines.flatMap((line, i) => line.startsWith(prefix) ? [i + 1] : []);
    if (hits.length !== 1) throw new Error('Missing or ambiguous numeric section: ' + prefix);
    return hits[0];
  };
  const range = (from, until) => anchor(from) + ',' + (anchor(until) - 1) + 'p';
  const ranges = [range('## Before You', '**Walk a schedule'),
    range('If only an excerpt', 'For requested comparisons'),
    range('Before scoring', '**Key compound'), anchor('**Reconcile by behavior') + ',$p'];
  return setup.replace(/sed -n '[^']+' test-guide[.]md/, () => "sed -n '" + ranges.join(';') + "' test-guide.md");
}
