// Compare reports from a single scope. Labels identify candidate decisions only.

export function drift(reports, size) {
  const inventories = reports.map(({ findings }) => {
    const counts = [], witnesses = [];
    let unmapped = 0;
    for (const { symptom, title, riskCode, severity } of findings) {
      const id = /^\[O([1-9]\d*)\]/.exec(symptom)?.[1];
      if (!id || Number(id) > size) unmapped++;
      else counts.push([riskCode, severity, Number(id)]);
      witnesses.push(JSON.stringify([riskCode, severity, title, symptom]));
    }
    return { counts: counts.sort(), witnesses: witnesses.sort(), unmapped };
  });
  const pairs = [];
  for (const [i, a] of inventories.entries()) {
    for (let j = i + 1; j < reports.length; j++) {
      const b = inventories[j];
      const mappedChange = JSON.stringify(a.counts) !== JSON.stringify(b.counts);
      const textChange = JSON.stringify(a.witnesses) !== JSON.stringify(b.witnesses);
      const scored = Number.isFinite(reports[i].score) && Number.isFinite(reports[j].score);
      const incomplete = !scored || !!(a.unmapped || b.unmapped);
      const tied = scored && reports[i].score === reports[j].score;
      pairs.push({ rounds: [i + 1, j + 1], tied, mappedChange, textChange, incomplete,
        review: !scored || (tied && (mappedChange || textChange || incomplete)) });
    }
  }
  return { inventories: inventories.map(({ counts, unmapped }) => ({ counts, unmapped })), pairs };
}

// Candidate matches are for review only. Preserve duplicate witnesses, novel
// claims and disagreements about the mechanism even when totals are identical.
export function fullDrift(reports, size) {
  const { pairs, inventories } = drift(reports, size);
  const groups = new Map(), witnesses = new Map(), pending = [];
  const rounds = reports.map(({ findings }, i) => {
    const mechanisms = [], details = [], rows = new Map();
    for (const [j, f] of findings.entries()) {
      const { riskCode, severity, symptom, title, file, line, source, consequence, remedy } = f;
      details.push(JSON.stringify([riskCode, severity, title, symptom, file, line, source, consequence, remedy]));
      const tag = /^\[O([1-9]\d*)\]\s+\{(omit|boundary|policy|interaction|type)\}(?=\s)/.exec(symptom);
      const ref = [i + 1, j + 1];
      if (!tag || Number(tag[1]) > size) { pending.push(ref); continue; }
      const row = JSON.stringify([riskCode, Number(tag[1])]);
      rows.set(row, (rows.get(row) ?? 0) + 1);
      // A repeated concrete change and call can survive a mechanism relabel.
      // Compare ordered code spans only. Never interpret report expressions.
      const literals = [...symptom.matchAll(/`([^`\n]+)`/g)].map(m => m[1]);
      if (literals.length >= 2 && literals.some(t => /[\w.]\([^)]*\)/.test(t))) {
        const witness = JSON.stringify([riskCode, Number(tag[1]), literals]);
        if (!witnesses.has(witness)) witnesses.set(witness, []);
        witnesses.get(witness).push(ref);
      }
      const key = [riskCode, Number(tag[1]), tag[2]];
      const id = JSON.stringify(key);
      if (!groups.has(id)) groups.set(id, { key, refs: [] });
      groups.get(id).refs.push(ref);
      mechanisms.push(JSON.stringify([...key, severity]));
    }
    return { rows, mechanisms: JSON.stringify(mechanisms.sort()), details: JSON.stringify(details.sort()) };
  });
  for (const pair of pairs) {
    const [a, b] = pair.rounds.map(n => rounds[n - 1]);
    // Separate changes in breadth from changes in findings per shared row.
    // Counts describe the reports. They carry no scoring weight.
    pair.changes = [...new Set([...a.rows.keys(), ...b.rows.keys()])].sort().flatMap(key => {
      const before = a.rows.get(key) ?? 0, after = b.rows.get(key) ?? 0;
      if (before === after) return [];
      const kind = !before ? 'added' : !after ? 'absent' : 'multiplicity';
      return [{ row: JSON.parse(key), before, after, kind }];
    });
    pair.mechanismChange = a.mechanisms !== b.mechanisms;
    pair.detailChange = a.details !== b.details;
    pair.incomplete ||= pending.some(([n]) => pair.rounds.includes(n));
    pair.review = pair.incomplete || pair.detailChange || !pair.tied;
  }
  const repeated = [...witnesses.values()].filter(refs => new Set(refs.map(([n]) => n)).size > 1);
  return { inventories, pairs, candidates: [...groups.values()], repeated, pending };
}

// A trusted adapter supplies a complete output matrix in finding order.
// Retain only candidates with competing observed modes for manual inspection.
export function splitCandidates(candidates, round, count, { baseline, changes }) {
  if (changes.length !== count || baseline.length === 0) throw new Error('Incomplete matrix');
  const modes = changes.map(delta => {
    const outputs = baseline.slice();
    if (!Object.keys(delta).length) throw new Error('Unresolved change');
    for (const [key, value] of Object.entries(delta)) {
      if (!/^[1-9]\d*$/.test(key) || Number(key) > baseline.length || value === baseline[key - 1])
        throw new Error('Invalid delta');
      outputs[key - 1] = value;
    }
    return JSON.stringify(outputs);
  });
  return candidates.flatMap(({ key, refs }) => {
    const partitions = new Map();
    for (const [r, n] of refs) {
      if (r !== round) continue;
      const mode = modes[n - 1];
      if (!mode) throw new Error('Missing observation');
      if (!partitions.has(mode)) partitions.set(mode, []);
      partitions.get(mode).push(n);
    }
    return partitions.size > 1 ? [{ key, round, partitions: [...partitions.values()] }] : [];
  });
}
