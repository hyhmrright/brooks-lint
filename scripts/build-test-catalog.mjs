/** Turn a single trusted run into a deterministic, verdict-free mapping plan. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validateObservation } from './reconcile-test-probes.mjs';

export function buildCatalog(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('Empty observation inventory');
  const { source, testHash } = rows[0];
  const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const ids = new Set();
  const mutations = new Map();
  const catalog = rows.map(row => {
    validateObservation(row);
    const { patch, args, baseline, changed, mutationHash, outcome, assertion } = row;
    if (source !== row.source || testHash !== row.testHash || !hash(testHash) || !hash(mutationHash)) {
      throw new Error('Mixed or invalid scope');
    }
    if (outcome === 'current' || (outcome === 'escape' && assertion != null)
        || !Array.isArray(args) || !Array.isArray(patch) || patch.length !== 2
        || !patch.every(x => typeof x === 'string') || !patch[0] || patch[0] === patch[1]) {
      throw new Error('Expected a measured literal change');
    }
    const fingerprint = JSON.stringify([patch, outcome, assertion]);
    if (mutations.has(mutationHash) && mutations.get(mutationHash) !== fingerprint) {
      throw new Error('Inconsistent mutation');
    }
    mutations.set(mutationHash, fingerprint);
    const id = createHash('sha256').update(JSON.stringify([patch, args])).digest('hex').slice(0, 16);
    if (ids.has(id)) throw new Error('Duplicate candidate');
    ids.add(id);
    return { id, patch, args, baseline, changed };
  });
  catalog.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return { source, testHash, catalog };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(buildCatalog(JSON.parse(readFileSync(process.argv[2], 'utf8'))), null, 2));
}
