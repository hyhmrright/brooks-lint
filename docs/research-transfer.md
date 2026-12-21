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

## Numbered results

Track each top-level numbered results file and the Verify 125 follow-up.
Apply means the named check transfers, with its positive and negative case
in the paired controls. Hold excludes the proposed intervention from defaults.
The offline test checks file coverage, installed text and case references.
It cannot validate model behavior or infer readiness from a study number.

| File | Decision | Installed file#text | Control task | Basis |
| --- | --- | --- | --- | --- |
| `obligation108-results.md` | Apply | _shared/behavior-checks.md#actual entry point | Review an optional notification gate | The public effect can differ from a helper result. |
| `edit111-results.md` | Apply | _shared/behavior-checks.md#same legal input | Compare two range edits | Compare concrete deltas on matched inputs. |
| `typed112-results.md` | Apply | _shared/behavior-checks.md#compile failure | Test a typed edit | Exclude invalid variants. |
| `poly114-results.md` | Apply | _shared/behavior-checks.md#type and build constraints | Test a typed edit | Respect each language's binding and type checks. |
| `gate115-results.md` | Apply | _shared/behavior-checks.md#interior value | Compare two range edits | Endpoint agreement can hide a wider change. |
| `gate116-results.md` | Apply | _shared/finding-identity.md#observable consequence | Compare uncapped Health scans | Equal scores hide changed findings. |
| `state117-results.md` | Apply | _shared/behavior-checks.md#retained | Review a rejected set insertion | A rejection can mutate state. |
| `gate118-results.md` | Hold | — | — | Keep experimental scoring offline while identities remain unstable. |
| `go121-results.md` | Hold | — | — | The prompt failed its promotion gate. |
| `retain123-results.md` | Apply | _shared/finding-identity.md#recovered by replay | Compare uncapped Health scans | Separate prior evidence from fresh discovery. |
| `verify124-results.md` | Apply | _shared/behavior-checks.md#sibling assertions | Test one-line guards | Passing one test leaves wider coverage open. |
| `verify125.md` | Apply | _shared/behavior-checks.md#binding | Test a typed edit | Require a meaningful substitution before checking effects. |

## Offline regression checks

- L0 runs repository consistency, unit, structural, parser and fixture checks
  with `npm run check`. The Node 22 CI lane sets `BROOKS_REQUIRE_ALL_TESTS=1`
  to reject skipped Node or Python tests. To reproduce locally install the
  pinned Lean toolchain and Go, set `BROOKS_TEST_TYPESCRIPT` to the absolute
  TypeScript 5.9.3 compiler module path and run with the same flag.
- L1 runs within L0 or separately with
  `node --test scripts/offline-regression.test.mjs`. Compare each direct
  identity, pending count and cross-round union against the frozen Retain
  123 reports. Preserve historical failures. Investigate drift against the
  original evidence before changing the fixture.
- The same test caps UTF-8 bytes of representative installed instructions.
  Count each selected passage once, including shared guides and the numeric
  excerpts. Sweep native uses the Test core and Audit without refactoring.
  The dry run includes in-memory ledger and authorization excerpts.
  Budgets exclude project input, conditional lookups, tools and responses.
  Review route changes alongside the limits. Bytes cannot predict token bills.
- L2 targeted and L3 full model comparisons each require explicit approval.
  Freeze cases, exclusions and costs first. Report completion, recall,
  negative controls with any false positive, gross and uncached tokens
  separately. Do not infer any of these from an offline pass.

## Domain research disposition

Compared the 19 skill-changing commits on
[research/domain-packs at 46e7c37](https://github.com/hyhmrright/brooks-lint/tree/46e7c374d06450a82a43846cc7b4083691998ea5)
with main at ca6dab2. Keep the research snapshot for provenance.

- Apply de9df43 in Test Step 4 for standard and numeric reads. Carry witnesses
  through Health and Sweep without charging the suite. The compact map keeps
  the scored findings and required heading order intact.
- Adapt the timed and ownership cases from docs/research/runtime-hard-benchmark.md
  as conditional checks in skills/_shared/runtime.md. See the paired examples
  in evals/behavior/transfer.md. The examples specify expectations only.
- Keep current Review caller checks, Debt ownership and change evidence,
  Audit Step 7 lifecycle, dispatch, partial-result and state checks, Health
  scoring ledger and Sweep stop rules. Current selective reads supersede
  the older whole-guide compression. Preserve Verify and its proof gate.
- Leave the proposed domain packs, runtime runner and historical campaigns on
  the research branch. Their fixtures do not establish general accuracy or
  independent validation. See docs/research/focused-skill-recovery/release-decision.md
  on that snapshot for the original comparison limits.

## Remaining branch evidence

- [Verify197](https://github.com/hyhmrright/brooks-lint/blob/d1b2ab09fa51f9b076c84d5c1a7ec5d25b8a3eca/docs/verify197.md#independent-execution)
  supplies counterexamples for Test. Check failure status, repeated dispatch,
  mutable setup and nonfinite values on both reading paths. Only 15 of 26
  projects met all gates. Keep repository-specific excerpts, runner and
  candidate scoring experiments isolated.
- [Stream controls](https://github.com/hyhmrright/brooks-lint/blob/76cba8158aeef66e8d85f8fae79a080ee6474dd9/docs/research/architecture-boundary-witness/transfer.md)
  distinguish a last read with data and EOF from a later empty read.
  Review and Test share the conditional probe. Audit Step 7 already covers
  the refactor branch through extension dispatch and post-transition checks.
- [Six-skill retest](https://github.com/hyhmrright/brooks-lint/tree/133341003f758c5d0455771e7e6c7053876968c4/evals/research/six-skill-retest)
  froze synthetic controls against an older baseline. Its offline receipts
  support fixture design only. Keep the unrun comparison separate.
