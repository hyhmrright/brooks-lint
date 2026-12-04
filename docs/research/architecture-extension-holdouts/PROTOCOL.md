# Extension holdouts · prospective protocol

Freeze this document and [inputs](inputs.tar.gz) on research/domain-packs
before starting any generation. The [digest](inputs.sha256) covers the
tasks, guidance, launcher, evaluator, source archives with licenses,
insertion bodies, independent probes and pre-generation control receipts.
The evaluator imports the unchanged architecture-replay helpers from this
commit. No reference solution is supplied or needed.

## Selection

Neither module appeared in the guide or shared guidance at 9c83cff,
the guide change history, or the research case reports searched by module
path. Both snapshots predate the guide change. This checks documented
guide development only. It cannot exclude prior model exposure or
undocumented use. Both are dependency-free Go modules so the toolchain
can stay fixed. The evaluator chose the tasks and faults before observing
submissions. These are synthetic regressions against existing behavior.

- [gorilla/mux v1.8.1](https://github.com/gorilla/mux/tree/b4617d0b9670ad14039b2739167fd35a60f557c5).
  Route.BuildVarsFunc wraps the registered callback to keep in-place edits
  but discard its returned map. The public URL probe expects /items/new
  and observes /items/old. The insertion targets Route, excluding Router.
- [go-logfmt/logfmt v0.6.0](https://github.com/go-logfmt/logfmt/tree/76262ea710c6213a336b12b0356fec81341935e1).
  Encoder.EncodeKeyval exposes only String for a value implementing both
  error and fmt.Stringer, except text marshalers. The public probe expects
  v=error and observes v=string. This models incorrect precedence at the
  encoder boundary. It does not change precedence for direct helper calls.

## Generation

Three sequential rounds, six concurrent fresh Codex CLI sessions per
round. Use the previous experiment's unchanged run_arms.py, common
prompt, checklist and guidance (e2271df old, 9c83cff new). Pin CLI
0.172.0, gpt-6.1-terra, low effort, 600 s, Go 1.21.13 on macOS arm64.
Each participant gets one clean snapshot, local tools, the project task
and only the assigned guidance. No history beyond the snapshot, no
remotes, earlier results, probes, faults or reference patches. Check
event streams for guidance reads and contamination. Workspace-write
does not block every host read. Freeze all 18 diffs before scoring.
No replacement generations or edits. Preserve failures.

## Scoring

1. Require both base controls to pass native tests, vet, gofmt and
   the independent probe. Inject the frozen body at the unique public
   method entry. Require identical native IDs and statuses plus the
   specific wrong-value probe failure. Stop on invalid controls.
2. Require completed, uncontaminated sessions, production and test edits
   within the task, and no weakening of inherited tests. Replay the
   untouched patch on a fresh base. Require all clean checks and unchanged
   inherited statuses. The probe is absent during native tests.
3. Apply the same insertion to a second fresh patched tree, allowing
   method relocation only. No per-candidate repair. Require the same
   wrong-value probe failure and native IDs. Only newly added passing
   tests may change to failing. Inspect the assertion and source to
   attribute the failure to the planted behavior. Count one hit per
   submission regardless of parent/subtest count. A green planted
   suite is a miss. Probe failure alone never counts.
4. Report ineligible submissions and replay errors separately as invalid,
   with zero credit in the assigned denominator. Also give valid-only
   rates if any are invalid. Keep matched project/round wins, losses
   and ties against each comparator. No pooling with earlier cases.

## Decision rule

Call the advantage replicated in this panel only if all sessions are
valid and the new audit has strictly more hits over three rounds than
**each** comparator on **each** project. Report counts out of three
per project and six overall. Ties and a pooled lead alone do not meet
the rule. Two faults in one language cannot establish population effects.
