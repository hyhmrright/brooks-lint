# Deep12 v1

Twelve distinct integrated PRs from repositories outside PR30, Hard12 and
Open18. Purposive selection after source inspection. D01–04 require cache
state, iterator consumption, inherited configuration or live alias tracing.
D05–06 are controls. No target, tests, probes or metadata in Review inputs.
Test excerpts are evaluator-written and independent of upstream test coverage.
D07, D08, D09 and D11 mix duties. D09–11 omit fixtures. D12 checks one
iteration contract with a synchronous neighbor. No execution by respondents.

A uses this general prompt.

> Check the contract, changed behavior, callers, edge cases and relevant tests.
> Look for counterexamples and false positives. Prioritize concrete consequences,
> cite evidence, state uncertainties and recommend the smallest useful action.

B is 3.0 and C is the Open18 follow-up. See registration for revisions.
Rotate ABC, BCA, CAB starting at D01. Run six triplets concurrently, once
per arm. Preserve attempts. Retry the entire triplet once on infrastructure
failure only. Timeout, empty or over 350 words fails. No adaptive tuning.

## Blind grading

Use two anonymous assessments per answer and a third for disagreement
on axes, decision or unsupported claims. Audit against sources uniformly.
Report any corrections. Score five independent bits in order.

1. Identify the keyed introduced mechanism or avoid false alarm on controls.
   D04 requires new unbounded growth, irrespective of prior storage integrity.
   Credit other verified issues separately. Test must classify each assertion
   (detected, unchanged gap, wrong expectation or unknown), including visible
   siblings. Missing fixture names are placeholders, not test failures.
2. Locate the decisive code and connect it to behavior or assertions.
3. Give a concrete before/after witness or checked control path. For Test
   require a distinguishing assertion and a stable nearby passing control
   with predicted results. Equivalent precise prose counts.
4. Bound claims to visible evidence, distinguish inherited behavior and
   avoid guessing omitted results. Mark material false claims unsupported.
5. Give a targeted remedy or guard, retain adequate protection, correct
   wrong expectations, or state limits for clean controls. For ANY omitted
   rows explicitly ask for the original data and expected results before
   substitutes. An imperative to supply the named fixture counts. Merely
   identifying missing names or suggesting replacement tests fails.

## Reporting

Strict requires all five and no unsupported claim. Report paired wins/losses,
discoveries out of four, control alarms, explicit requests out of three and
preserved sibling results. Separately measure standard fallback on D07–11
via served reading-plan.md and test-guide.md reads (also report core line
coverage), and D12 guide avoidance. A has no guide. Count calls, denials,
exact duplicates, pooled input including cached tokens, median uncached
input, output and elapsed seconds per track. Exclude grading costs.
Require C strictly above both on strict and Review discoveries, no more
alarms or unsupported answers, all Test routing and request checks, lower
pooled and median uncached input than B per track without more denials.
Report each component even if another fails. No release inference.
