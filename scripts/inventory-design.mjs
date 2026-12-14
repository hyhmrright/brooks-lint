import { generate } from './probe-grid.mjs';
import { projects, systematic } from './probe-design.mjs';

export { projects };

export function duties(source, index) {
  const grid = generate(source, ...(index === 2 ? [45, 50] : []));
  return [...new Set(grid.rows.map(r => r.group))];
}

export function prompt(project, groups) {
  return systematic(project) + ' Use this source-only checklist (line and decision). It includes tested decisions. ' +
    'Account for each item in your suite map. For each surviving change give the six-field example in its scored symptom or in a separate unscored section if the contract is uncertain. ' +
    'Still look for other gaps. Checklist: ' + JSON.stringify(groups);
}

export function request(project, files) {
  return prompt(project, duties(files[0].content, projects.indexOf(project)));
}
