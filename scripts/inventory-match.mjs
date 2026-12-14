import { records } from './verified-text-panel.mjs';
import { check } from './text-panel.mjs';
import { parseReport } from './report-parse.mjs';

// Accept punctuation after a span and Markdown's doubled delimiters.
// Keep the original strict parser and scores as the control.
export function allRecords(index, text) {
  const normalized = text.replace(/\x60\x60 *(\[\d+,\s*\[.*?\]) *\x60\x60/g, (_, body) => '`' + body + '`')
    .replace(/\]`(?=[.,;:!?])/g, ']` ');
  return records(index, normalized);
}

export function expanded(index, text) {
  return allRecords(index, text).filter(r => r?.length === 6);
}

export function claims(data, index) {
  return data.runs.filter(run => run.index === index).map(run =>
    parseReport(run.answer, { mode: 'test' }).findings.filter(f => f.riskCode === 'T5')
      .flatMap(f => expanded(index, f.symptom)));
}

// A character can occur in identifiers and ranges on the same line.
// Bind a literal deletion only inside the supported flat class, with
// exactly one token and a unique resulting statement plus measured delta.
export function bind(matrix, row) {
  const strict = check(matrix, row);
  if (!row || strict.status !== 'unsupported') return strict;
  const [line, args, old, next, member, replacement] = row;
  if (!['_', '.', '-'].includes(member) || replacement !== '') return strict;
  const site = matrix.rows.find(r => r.line === line);
  const body = site?.promise.match(/re\.compile\("\[\^([a-zA-Z0-9_.-]+)\]"/)?.[1];
  if (!body || body.match(/[a-zA-Z0-9]-[a-zA-Z0-9]|./g).filter(t => t === member).length !== 1) return strict;
  const offset = body.lastIndexOf(member);
  if (member === '-' && offset !== body.length - 1) return strict;
  const k = matrix.inputs.findIndex(a => JSON.stringify(args) === JSON.stringify(a));
  if (k < 0 || matrix.baseline[k] !== old) return strict;
  return check(matrix, [line, args, old, next, body, body.slice(0, offset) + body.slice(offset + 1)]);
}
