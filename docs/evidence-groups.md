# Decision-level scoring experiment

The [source-assisted panel](inventory-panel.md) found repeated exact
witnesses despite large changes in report scores. Here each verified
T5 decision and contract violation within an entry gets one balanced
deduction. Separate character decisions and separate writes retain
independent deductions. Two severities on the same duty suppress the
grouped score. The shipped Health Score and guides are unchanged.

| Entry | Recomputed reports | Verified subset | Residual spread | Stable primary edits |
| --- | --- | --- | ---: | ---: |
| Join | 85/90/75 | 55/55/50 | 10 | 9/10 |
| sanitize_ltsv_label | 70/75/65 | 80/80/80 | 10 | 4/4 |
| removeTrailingSlash | 100/100/100 | unavailable | 0 | no supported edits |
| Scrub | 90/79/80 | 90/90/90 | 11 | 0/2 |
| htmlUnescape | 80/85/60 | 85/85/85 | 20 | 3/3 |

No entry passes. Residual scores keep the entire original deduction of
any finding containing unresolved evidence, including mixed findings.
The two controls overlap and must never be added. Equal grouped scores
hide differences in exact edits, severity, multiplicity, report grouping
or unresolved symptom text in ten round pairs. Wording changes alone
can trigger this conservative check. It covers scored findings and
does not establish semantic equality of free prose or unscored notes.
The gate also requires repeated primary hits, positive grouped scores,
correct arithmetic, no pending or follow-up decisions, no unresolved
claims and a maximum range of five in each series.

## Additional projects

Three isolated low-reasoning Codex sessions per pinned project saw
source lines and tests without mutant answers. The line lists are
hand-selected. The model and prompt hashes are in the reports archive.
The mutation catalog was developed during collection, so this is
exploratory evidence without a preregistered denominator.

- huandu/xstrings promises the replacement string once per error run.
  Two primary edits strip a final exclamation point at independent
  writes. No report identified those exact edits. After inspecting
  reports we also ran guarded truncation and whitespace trimming at
  both writes. These explain the repeated sites in all rounds but
  earn zero primary hits. The subset score includes those follow-ups.
- sindresorhus/escape-goat documents five entities in its readme.
  The three surviving global-flag deletions leave a repeated entity
  encoded. Round two also cited the greater-than edit, caught by the
  existing repeated closing delimiters in test.js. It reported 80
  against a recomputed 85. Case changes and the leading-zero spelling
  have no supported violation here. Six surviving variants remain
  unclassified, including one without a distinguishing grid input.

These two projects yield three repeated exact matches across five
supported primary edits. Pooling them with the earlier 13/14 would
obscure the change in sampling and the failure on Go. One blocked
example suffices to rule out a zero-error claim.

## Reproduction

Run `node scripts/group-panel.mjs` offline with a POSIX shell. For
re-execution place trusted clones named xstrings and escape-goat at
the pinned revisions under the same parent. The runner uses Go 1.27.5
on the scoped TestScrub and helper with the strings.Builder alias, and
Node 26.15 on all 21 JavaScript equality assertions with a synchronous
adapter in place of AVA. Only fixed edits are executed. Extra report
inputs do not expand the contract grid.

```sh
node scripts/group-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/groups101-observations.json
```

Use `--verify "$dir"` with the original six private traces or opt in
to new sessions with `--discover "$parent" "$model"`. Fresh sessions
produce separate evidence and different hashes.

See the [frozen string panel](duty-panel.md) for independent runs and retrospective adjudication.
