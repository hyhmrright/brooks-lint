// Compare one matched pair after independent execution and suite vetoes.
// Each row is a confirmed input and all distinct surviving behaviors it
// exposes on the same frozen grid. Body IDs are explicit mentions only.
export function recallPartition(grid, baseline, candidate) {
  const index = new Map();
  const valid = id => Number.isSafeInteger(id) && id > 0;
  for (const { input, behaviors } of grid) {
    if (typeof input !== 'string' || !input.trim() || index.has(input) ||
        !Array.isArray(behaviors) || !behaviors.length || ![...behaviors].every(valid))
      throw new Error('Invalid detection grid');
    index.set(input, new Set(behaviors));
  }

  function inspect({ inputs, named }) {
    if (!Array.isArray(inputs) || !Array.isArray(named)) throw new Error('Missing observations');
    const exposed = new Set();
    for (const input of inputs) {
      if (!index.has(input)) throw new Error('Unverified input');
      for (const id of index.get(input)) exposed.add(id);
    }
    for (const id of named) if (!exposed.has(id)) throw new Error('Unsupported body claim');
    return { inputs: new Set(inputs), named: new Set(named), exposed };
  }

  const a = inspect(baseline);
  const b = inspect(candidate);
  const added = (left, right) => [...right].filter(x => !left.has(x));
  const mentions = added(a.named, b.named);
  return {
    newInputs: added(a.inputs, b.inputs),
    lostInputs: added(b.inputs, a.inputs),
    newlyExposed: added(a.exposed, b.exposed),
    lostExposure: added(b.exposed, a.exposed),
    namedOnExisting: mentions.filter(id => a.exposed.has(id)),
    namedOnNew: mentions.filter(id => !a.exposed.has(id)),
    lost: added(b.named, a.named)
  };
}
