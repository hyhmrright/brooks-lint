# Separating discovery from probe scoring

Twelve isolated Codex sessions (gpt-6.1-terra, low reasoning) used the
test guide at c2e52ed. Each received a pinned snapshot, source candidates
and an example format. No session received edits, outputs, scores or prior
reports. Backoff and Scule repeat the [previous control](obligation-panel.md).
Retry-go capacity accounting and Defu plain-object classification are new
scopes. These are scoped test reviews with source hints. No result applies
to an entire upstream project.

## Measurements

1. Recompute each full report with balanced weights. Keep the reported
   score for comparison. A malformed review suppresses score comparisons.
2. Replay reviewed edits against the scoped tests and typed input data.
   Count a discovery hit once per surviving edit when the witness matches
   the input, original output and changed output exactly. One witness can
   match several edits. Report the three-session union, unobserved edits
   and changes in hit identity against the previous control separately.
3. Intersect the candidate duties of every witness in one finding. Only
   a single shared duty permits grouping. For an outcome collision, use
   the original edit fragment if it uniquely identifies the cited source
   candidate and resolves the tie. This works without adding a project
   line table. Conflicting existing bindings stay pending. The duty labels still come from a reviewed edit
   catalogue. A shared outcome cannot prove that two repairs are identical.
   Preserve all references, ambiguous examples, grade conflicts and other
   risks. Check the exact hit set after grouping in each round.
4. Independently charge one balanced warning per duty with a surviving
   edit distinguished by the generated inputs alone. Keep an edit without
   a distinguishing input unresolved. Split generated inputs by SHA-256
   modulo three (first eight hex digits), withholding one bucket at a time.
   Check missing edits even when duty counts agree. Replay withheld inputs
   for unresolved edits until a witness is found or the budget runs out.
   Recovery within the stored matrix is expected by construction.
5. For the combined experiment retain every pending deduction and each
   linked duty outside the probe budget. Preserve critical grades. Pending
   evidence can overlap a charged duty, and a probe warning can outweigh
   a suggestion. A surviving edit establishes a detectable difference,
   without establishing contract relevance or severity. Keep this experiment
   separate from the shipped Health Score.

## Results and adoption

Each spread is the maximum minus minimum in points. Raw, grouped and
combined use three fresh reports. Probe uses three overlapping subsets
of inputs. Recheck repeats the combined measurement after inspecting the
reports and adding eight changes. It cannot establish blind performance.

| Scope | Blind hits | Raw | Grouped | Probe | Combined | Recheck |
| --- | --- | --- | --- | --- | --- | --- |
| Backoff | 16/19 | 15 | 10 | 0 | 5 | 5 |
| Scule | 9/11 | 17 | 17 | 5 | 10 | 5 |
| Retry-go | 4/5 | 10 | 10 | 0 | 10 | 5 |
| Defu | 2/7 | 6 | 6 | 5 | 10 | 10 |

The source tie breaker was developed after examining collisions in this
panel. All discovery sessions were blind to the edits. No scoring rule
here has held-out validation. Two score headers disagree with the findings.
Scule round three says 60 and corrects itself to 72 later. Defu round two
says 70 and computes to 69.

Replaying the old control reports gives combined spreads of 1 and 5.
Fresh Backoff loses edit 21 and gains 14 and 19. Scule loses 13 and 17
and gains 14 and 15. IDs are zero-based within each scope. The review
queue includes generated witnesses for all missed distinguishable edits.
Backoff overflow edit 9 remains unresolved. Two Scule reports predict
a gap when removing the falling-edge state update, but edit 18 fails four
tests. Matching a blocked outcome flags it for review and cannot earn a hit.

The recheck covers numeric precision, additional separators, capacity
boundaries and tag checks. The added precision and space examples depend
on model inputs. The generated budget remains separate. Defu still lacks
a faithful representation of inherited properties and custom prototype
chains. Extending that input format and retesting on unseen projects
takes priority over adopting the score. Only one of four primary combined
spreads met five points and the rejected edits show why review matters.

## Reproduction

Use the pinned revisions in `evals/codex/ledger-projects.json` in trusted
clones under PARENT, named backoff, scule, retry-go and defu. Use the
[previous environment](obligation-panel.md) with retry-go's Go modules
cached. The runner checks ten Backoff tests, 63 Scule runtime cases,
12 Go test/subtest outcomes for the capacity pool and two Defu utility
cases. It adds one probe per scope. Go parent failures include subtest
failures. Only zero versus nonzero matters. Temporary copies provide no
sandbox. Model examples are JSON data and never executable source.

```sh
node scripts/ledger-panel.mjs
node scripts/ledger-panel.mjs --verify PRIVATE_TRACE_DIR
node scripts/ledger-panel.mjs --execute PARENT > replay.json
diff -u evals/codex/ledger-observations.json replay.json
node scripts/ledger-panel.mjs --recheck PARENT > extra.json
diff -u evals/codex/ledger-recheck.json extra.json
```

For an opt-in fresh collection run
`node scripts/ledger-panel.mjs --discover PARENT MODEL`, then append the
printed trace directory to the execution command to analyze the new reports.
The frozen replay uses the archived platform's outputs. Duration conversion
at overflow can vary with architecture.

The [retention panel](retention-panel.md) replays historical witnesses and evaluates the same scoring rules on two new projects and Defu.
