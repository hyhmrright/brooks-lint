# Stateful test evidence

Use only relevant probes with the [behavior checks](../_shared/behavior-checks.md).
Establish the public obligation and a legal sequence first.

- Cache or state machine — seed, update, then observe through a real reader.
  Respect invalidation windows. Check a forbidden transition for retained state.
- Retries or redelivery — repeat the same event identity after an ambiguous
  completion. Contrast a distinct event. Count durable effects where idempotence
  is promised. A second attempt can be required.
- Transactions — fail after a successful prefix. Compare visible writes with
  the promised rollback or partial progress from the correct observer.
- Asynchronous work — distinguish acceptance from completion. Follow errors,
  cancellation, final state and resource release through the promised boundary.
  A registered callback alone cannot prove its effect.
- Authorization — hold the operation fixed and vary the caller's established
  role or owner. Check denied side effects through the actual enforcement point.

Trace mocks to the real adapter contract. Recompute expected values independently
of shared helpers. A copied algorithm can reproduce a production defect. Show
the wrong original separately, then seek an independently demonstrated escape against
a passing baseline. A failing baseline, equivalent edit or catching sibling
cannot support that escape. No deduction for a hypothetical obligation.
