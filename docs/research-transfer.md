# From experiments to shipped checks

Scope covers the October–December work through main `17855d7`. This is a
maintenance index. Interactive reviews read the installed guides only.
The [paired controls](../evals/behavior/transfer.md) specify expected behavior.
No new model results or changes to score weights are implied.

| Evidence | Installed use | Limit |
| --- | --- | --- |
| [Six-mode comparison](skill-value-diagnosis.md), [benchmark evidence](benchmark-evidence.md), [severity calibration](severity-calibration.md) | Keep change attribution, explicit exposure, bounded Health scans and separate scoring owners. Audit now tests the first forced consumer upgrade and actual substitute use. | The historical Health loss remains evidence against broad superiority. |
| [Rejected state and explicit options](state117-results.md), [aliases](alias-panel.md), [typed substitutions](verify125.md) | Review and Test walk repeated calls, state on rejection, default versus override and final effects beyond a widened guard. | A changed intermediate value may leave public behavior intact. |
| [Caller, historical and path evidence](codex-behavior-evals.md#checking-a-proposed-test-against-its-caller-and-sibling-tests), guard and supplemental input audits | Compare active and inactive callers. Bind extra inputs to the same edit. [Test replay](../skills/brooks-test/witness.md#reviewed-suite-evidence) can now check host-reviewed one-line paths against original suite outcomes. | A helper result alone cannot establish a caller claim. Host attestations are trusted inputs. |
| [Tied scores](gate118-results.md), [retention](retain123-results.md), [evidence groups](evidence-groups.md) | Health, Debt and Sweep compare causes, affected inputs and changed effects before counting. Distinguish rediscovery from replay. | Equal finite vectors alone cannot merge obligations. Experimental scores stay offline. |
| [Updater failures](research/001-evidence.md), [certificates](research/verify-evidence.md) | Sweep includes config and version records in preflight. Verify checks a successful write control separately from the proof. | New CLI profiles and commit-time failures need their own evidence. |
| [Book inventory](../skills/_shared/source-coverage.md) and [debt limits](skill-value-diagnosis.md) | Each book now supplies a tradeoff check in its existing section. Debt compares post-migration work and measured recurrence costs for tied choices. | Break-even is a conditional calculation, never an observed benefit or priority multiplier. |
| [Map](../scripts/report-map.mjs) and [citation](../scripts/report-citations.mjs) checks | Compact English Test replay validates section order, optional pinned opening and per-finding citation form in the same draft as score and evidence. | Legacy reports retain their layout. Principle relevance still requires review. |

## Maintenance boundaries

- Maintain reusable report and suite checks in `skills/brooks-test/scripts/`.
  Historical entry points re-export the same functions or share validation.
  Run the offline gate after editing. Changing the calculator or book matrix
  invalidates prior host locks. Recreate them from reviewed inputs.
- Keep [frozen edit inventories](../scripts/edit-inventory.mjs), [veto audits](../scripts/veto-deductions.mjs),
  [paired costs](../scripts/usage-schedule.mjs), score spread and delivery
  schedules in the evaluation harness. They depend on independent records,
  multiple turns or a known answer set. Feeding them into ordinary discovery
  would either leak answers or require extra executions.
- Preserve historical panels, pinned project adapters and retrospective
  supplements as reproduction material. A generated substitution needs
  source and contract review before reuse. Never replay text from a report
  as code. The held experimental branch remains outside the shipped tree.
