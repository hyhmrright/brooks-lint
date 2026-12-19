// Offline adjudication of one proposed input and one exact isolated edit.
// Callers supply reviewed evidence. Never infer survival from a missing run.
export function classifyClaim(claim, evidence) {
  const unknown = 'unresolved';
  if (!claim || !evidence || !['revision','edit'].every(key =>
    typeof claim[key] === 'string' && claim[key].trim() && claim[key] === evidence[key])) return unknown;
  if (evidence.baselinePassed !== true) return unknown;
  // A verified original assertion refutes the edit across callers.
  if (evidence.suite === 'assertion-failed') return 'refuted';
  if (evidence.suite !== 'passed' || typeof claim.caller !== 'string' || !claim.caller.trim() ||
      claim.caller !== evidence.caller || evidence.supported !== true) return unknown;
  const { input } = claim;
  if (!Array.isArray(input) || !input.length || !Array.isArray(evidence.input) ||
      input.length !== evidence.input.length) return unknown;
  for (let i = 0; i < input.length; i++) {
    if (!Number.isFinite(input[i]) || !Object.is(input[i], evidence.input[i])) return unknown;
  }
  if (evidence.reached === false) return 'unreachable';
  if (evidence.reached !== true || evidence.originalAssertion !== 'passed') return unknown;
  if (evidence.editedAssertion === 'passed') return 'masked';
  return evidence.editedAssertion === 'expected-difference' ? 'detected' : unknown;
}
