# Brooks-Lint — Full Sweep Guide

Reuse one evidence ledger and the focused guides in order. Complete the Iron Law
diagnosis in each pass before authorized changes. Produce one combined report.

**Runner and output contract** — For explicitly bounded repair artifacts, obey the
supplied files, paths, permissions and schema. Omit ambiguous, refused or unauthorized
replacements and explain in permitted fields. Returning text cannot establish
workspace edits or verification. Otherwise use the native workflow below.

### Step 0 — Scope and authorization

State the selected scope, the five-pass order and the permitted edit boundaries.
Honor authorization already given in the conversation; do not ask the user to
approve the same work again. If edit authority is absent, request it before
mutations. A read-only request belongs to health or the focused analysis skills.

Separate the requested work from dashboard coverage. Record (a) the local or
project-wide obligations the user asks to assess/repair, (b) checks required to
support that assessment or an authorized edit, and (c) broader dimensions for which
only a limitation can be reported. The five passes do not expand a bounded request
into a whole-project audit. An unassessed dashboard dimension is not automatically
a blocker to the requested work.

Preserve existing user changes. Never require a clean tree as permission to erase
or stash user work. Record the starting file state so each reversal can target only
this sweep's patch. Do not commit or push implicitly because the skill was invoked;
follow the user's and repository's explicit standing commit/push instructions.
High-risk or ambiguous repairs remain residuals unless separately authorized.

Apply project configuration from `common.md` before setting the budget.
Resolve a finite round cap (default 3, or a positive integer
`sweep.max_iterations` in configuration; warn and use 3 for an invalid value). It bounds **all** repair rounds,
including critical-only rounds. A user time or tool budget also bounds execution.
Stop and report the remainder on exhaustion rather than claiming convergence.

---

### Step 1 — Scope enumeration and state init

1a. Apply Auto Scope Detection from `../_shared/common.md` if the user did not
   specify files or a directory. Otherwise honor the user's explicit scope.

1b. Record the resolved configuration from Step 0, including `disable`,
   `severity`, `ignore`, `focus`, and `custom_risks`. Reuse it across rounds.
   Do not re-read the file in Step 6 just because files were modified.

1c. Initialize pipeline state (persists across all rounds):

   - **`unresolvable`** (set): findings retired after 3 failed attempts — keyed by stable finding ID and causal signature, retaining current file/line evidence. Never re-queued.
   - **`rounds`** (int, 0): count every repair round, including the initial pass.
   - **`finding_ledger`**: stable IDs, evidence, owning dimension, related dimensions,
     source snapshot, severity, status and verification. Merge the same causal
     defect seen by review/debt/audit; priority is metadata, not another deduction.
     Count it once in global totals and assign one scoring dimension. Revalidate
     any entry affected by an edit; moving line numbers do not make a new defect.
   - **`fix_log`** (list): each fix with file, line range, risk code, description, and outcome (`applied` / `reverted` / `retired`).

Before diagnosis or edits, apply common.md's contract-domain check. Put explicit
input preconditions and required rejection behavior in separate ledger fields.
Only an in-domain violation or independently established validation duty can
justify a repair; adding defensive checks changes behavior and is not automatically
a safe cleanup. Missing obligations required by the requested assessment are blockers, not zero-finding evidence. Missing facts about unrelated broader dimensions remain reporting limitations.

1d. Record the scope file list and run the relevant existing test/lint commands
before edits. Preserve command, exit status and failures as the baseline. An
existing failure is not evidence this sweep caused it. Without a usable baseline,
keep repairs requiring that safety evidence as Residual; do not revert unrelated
changes to make the baseline green.

---

### Step 2 — brooks-review pass (R1–R6 code decay)

Read `../brooks-review/pr-review-guide.md` and apply its evidence and uncertainty
rules to the authorized scope. Scan production files against all R-series risks defined in
`../_shared/decay-risks.md`.

2a. For each R-risk, apply its symptom checklist. Record each hit as a finding
   with: risk code, file + approximate line range, Symptom, Source,
   Consequence, Remedy, Severity (Critical / Warning / Suggestion), and
   **Fix-Class** (see Step 2b).

2b. Assign Fix-Class per finding:

   | Class | Criteria |
   |-------|----------|
   | **Safe** | Single-file, fully local, with established behavior and a relevant verification method. A private rename or constant extraction can qualify; a null guard or alleged dead-code removal requires contract/reachability evidence and is not safe merely because it is local. Exported-symbol changes are NOT Safe. |
   | **Extended-Safe** | Multi-file but (a) relevant tests cover the changed behavior and pass pre-fix, AND (b) the change does not rename, remove, or alter the signature of any publicly exported symbol, AND (c) touches ≤ 5 files in this pass. |
   | **Residual** | Public API break, cross-service boundary change, no test coverage to fall back on, or remedy ambiguous. NOT applied — carried to the Step 8 residual report. |

2c. Skip any finding that matches an entry in the `unresolvable` set.

2d. Finish the pass's Iron Law diagnosis and merge duplicate ledger entries before
   editing. Apply every Safe and Extended-Safe fix in this dimension, lowest risk
   within each severity tier first. For each fix: Edit or Write, then append
   one row to `fix_log` with outcome `applied`. If two fixes touch overlapping
   line ranges in the same file, apply higher-severity first, re-read the file,
   then apply the next.

2e. After all fixes in this dimension, run the project test/lint command if one
   exists (`package.json` scripts, `pytest`, `cargo test`, `go test ./...`, etc.).
   If a new failure appears relative to baseline: revert only this sweep's patches
   from this dimension in reverse order, re-running the relevant command after
   each revert until the baseline is restored. Never use a whole-file checkout to
   overwrite pre-existing changes. If attribution or safe reversal is uncertain,
   stop mutations and report the limitation.
   Mark each reverted fix with outcome `reverted` in `fix_log` and promote the
   finding to **Residual**. If no test command is found, note this once in the
   report and continue.

2f. Record dimension summary: N scanned, M Safe applied, K Extended-Safe applied,
   R reverted, P Residual.

---

### Step 3 — brooks-test pass (T1–T6 test decay)

Use the test guide and T catalog. Map the suite, marking excerpts. T5 requires
a demonstrated unprotected behavior. Only established obligations support Safe
behavioral tests. Unknown behavior or new test infrastructure stays Residual.
Apply Step 2 classification, edits, verification and summary here and in Steps 4–5.

### Step 4 — brooks-debt pass

Apply the debt guide to ledger findings and accumulated patterns such as repeated
workarounds, duplication, stale TODO clusters and dead flags. Distinguish unknown
intent. Pain × Spread sets priority only. Calibrate severity from impact and reach.

### Step 5 — brooks-audit pass

Apply the architecture guide across scope. Map dependencies, check R5, seams,
missing boundaries, god modules and exposed infrastructure. Keep judgment calls
Residual. Never auto-change module layouts, package names or public exports.

### Step 6 — Iteration loop

**Goal:** Re-scan what the fixes touched and converge. Stop on clean round,
cap, or no progress.

6a. Build the re-scan scope:
   - every file modified in Steps 2–5 of the current round, PLUS
   - every file in the same module as a modified file, PLUS
   - every file that statically imports from a modified file.

   Do not re-scan files whose dependencies were not touched. On monorepos
   where a "module" may span hundreds of files, narrow the same-module bucket
   to files that import from or are imported by a modified file (direct
   dependency graph only).

6b. Count the just-completed repair round. Revalidate affected findings and
   verification results. Retired, unsafe and unresolved-contract items stay in
   the residual set, not an automatic retry queue.

6c. Select the stop reason from the evidence, not from the replacement count:
   - Stop on an exhausted round/time/tool budget; report that cap and any blockers.
   - Otherwise, if an unknown governing obligation or missing verification prevents
     the required assessment or safe next repair, stop as **verification blocked**.
     Name the missing fact/check and the requested conclusion or authorized repair
     it prevents; leave the affected replacement set empty. If the missing fact
     cannot change that conclusion or repair safety, it is a coverage limitation,
     not a reason to block. Do not invent a wider assessment as a dependency.
   - Use **no actionable findings** only after the required scope is assessed and
     no actionable findings or assessment blockers remain. Zero edits alone is
     insufficient: protected behavior and unknown behavior are different states.
     A completed local assessment can stop cleanly while broader Architecture or
     Debt remains unassessed. Keep those limits in the dashboard; do not change a
     supported local clean stop into verification-blocked merely to make every
     dashboard row assessable. Conversely, an explicit required test/replay that
     is unavailable remains a blocker even when static inspection looks clean.
   - With known actionable findings but no safe progress, use **no progress** and
     retain the residuals. Otherwise repeat Steps 2–5 on the re-scan scope.
   A Critical finding does not bypass any cap. Map these meanings to the exact
   enum supplied by a structured-output task (for example, `verification-blocked`);
   do not replace a blocked state with a clean state because both have no patches.
   Retain unmodified evidence only where dependencies and assumptions are unchanged.

6d. After three failed verification attempts for the same causal finding, retire
   it with `"3-retry budget exhausted"`. Count attempts across moved line numbers
   using the stable finding ID. Retirement does not mean the issue was fixed.

---

### Step 7 — Residual aggregation

Collect everything that was NOT fixed in place, de-duplicated:

- All Residual-class findings from Steps 2–5 (first round + re-scan rounds)
- All `unresolvable` entries with their retirement reason
- All iteration-cap residuals from Step 6c

Sort Critical → Warning → Suggestion. Within each severity, list file path,
risk code, Symptom (one line), Remedy (one line), and the reason it was not
applied (`public API break` / `no test coverage` / `3-retry budget` /
`iteration cap`).

---

### Step 8 — Health dashboard and sweep report

Apply the health guide to the final source snapshot. Revalidate affected ledger,
graph and suite map entries. Keep proposals, applied edits, reversions and verified
changes distinct. Separate candidate receipts from actual run evidence. Build one
capped scoring view, retaining other residuals visibly without deductions. Reconcile
each owner and finding against current evidence in both directions. No diff skips PR.
Record evidence even for clean scans. Unassessed dimensions suppress their scores
and the composite. Update the scoped stop reason only for new evidence affecting
the requested work.

Use the combined template below with common reporting rules. Finalize and check
one health block within the complete draft per the health guide. Preserve verified
output exactly, including decoded report strings in structured fields. Omit numeric
health estimates if required verification fails. Avoid separate sweep scores or
comparisons between differently assessed snapshots.

For explicitly structured artifacts the requested schema takes precedence. Finish
the repair before serialization. Emit a single complete value with explanations
and actual verification limits in permitted fields only. For JSON use valid escaping,
no fences or surrounding prose. Parse the final value where permitted and available,
otherwise inspect it without claiming execution. Check paths, authorization and
behavior separately from syntax.

```
# Brooks-Lint — Full Sweep Report
Mode: Full Sweep | Scope: <files or directory>
Config: .brooks-lint.yaml applied from <source> — strictness: <preset>, N risks disabled, M paths ignored   # omit if no config

## Dimension Summary
| Dimension | Scanned | Safe Applied | Extended Applied | Reverted | Residual |
|-----------|---------|--------------|------------------|----------|----------|
| Review (R1–R6) | ... | ... | ... | ... | ... |
| Test (T1–T6)   | ... | ... | ... | ... | ... |
| Debt           | ... | ... | ... | ... | ... |
| Audit          | ... | ... | ... | ... | ... |

## Iteration History
Round 1: <classification — clean / critical-only / mixed>, <N> new findings
Round 2: ...
Stopped at: no actionable findings | iteration cap | no progress | verification blocked

## Fix Log
| # | File | Lines | Risk | Outcome  | Change |
|---|------|-------|------|----------|--------|
| 1 | ...  | ...   | R2   | applied  | Extract repeated constant |
| 2 | ...  | ...   | T4   | reverted | Test regression; promoted to Residual |
...

## Final Health Dashboard
<One finalized health block, or the explicit limitation without an invented total>

## Residual Items  (<K> not applied)
<Iron Law entries with Critical / Warning / Suggestion explicitly in each finding title, sorted by severity, with "Not applied because: ..." line>

## Summary
- Total findings detected: <N>
- Fixed this sweep: <M>
- Residual (needs human review): <K>
- Unresolvable (3-retry exhausted): <U>
```

If there are zero residual items and zero unresolvable entries, end with:
**"Sweep complete — no residual findings in the assessed scope."**
State the scope, checks actually run and coverage limits. Passing checks and an
empty ledger do not establish that the entire codebase is defect-free.

**Mode line in report:** `Full Sweep`
