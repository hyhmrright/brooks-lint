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
      const incomplete = !!(a.unmapped || b.unmapped);
      const tied = reports[i].score === reports[j].score;
      pairs.push({ rounds: [i + 1, j + 1], tied, mappedChange, textChange, incomplete,
        review: tied && (mappedChange || textChange || incomplete) });
    }
  }
  return { inventories: inventories.map(({ counts, unmapped }) => ({ counts, unmapped })), pairs };
}
