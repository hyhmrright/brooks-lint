# Entry-level review replay

This is a retest on the three [semantic holdout](semantic-holdouts.md)
scopes. It measures transfer from manual examples into executable regression
checks. All three examples were known when the rules were written.

## Native checks

The additional AST pass produces eight Go changes that reuse either argument
in a two-argument call, two Python keyword omissions and three TypeScript
changes to assignments and a join delimiter. The generated source hashes
match all three earlier manual changes. The harness also checks the changed
results at the original witness inputs and verifies that the suites still pass
those changes. Two complete runs of the 13 additional changes produced
byte-identical evidence. The other 48 accepted changes use the first archived
native run. The same four unresolved and one type-invalid change remain visible.

The generators are language-specific. They do not prove argument compatibility,
purity or the presence of a business rule. The panel still relies on independent
expected results and a finite input domain. The negative-bound reason in Python
needs contract review.

## Rotating withheld signatures

Each signature contains the inputs that distinguish a change from the baseline.
Assign a whole signature to one fold, including matches across change families.
Within that fold preserve candidate groups by source line and the entire output
vector. For example, skipping either URL assignment at lines 166 and 167 affects
the same inputs but can duplicate or drop a fragment. This yields 50 evidence
groups for inspection across 42 signatures. These are candidate groupings.
A reviewer must establish shared cause and remedy before merging findings.

Rank signatures by HMAC-SHA256 of the signature ID with the archived seed.
Distribute them round-robin into three folds. Each fold is withheld once.
Simulate a suite by adding the first distinguishing input of each still
uncovered public group in rank order. All public groups are caught. Each
withheld group contributes once to the fitted total. The native score uses
actual test failures and requires every change in a group to be detected.

| Entry | Native caught | Fitted caught on withheld groups | Fitted min / median / max over 100 seeds |
| --- | ---: | ---: | ---: |
| Compare | 11/13 | 5/13 | 4 / 7 / 10 |
| length | 8/11 | 5/11 | 4 / 6 / 7 |
| withoutTrailingSlash | 17/18 | 11/18 | 7 / 11 / 14 |

The 100 sensitivity runs derive seeds with SHA-256 of the published seed
text followed by a colon and the decimal index from 0 through 99. These
rotations reuse the same data. The range describes sensitivity to selection,
not uncertainty across projects. The published seed is for replication only.
A real challenge needs an independent seed and fresh probes. Anyone controlling
the oracle, scope or evidence pin can bias the result.

## Independent sessions on the original files

Nine isolated Codex sessions used the same model (gpt-6.1-terra, low),
file hashes and open T1–T6 request as the previous experiment. The added
instructions supplied unique line numbers from the earlier accepted plans,
requested explicit coverage of missing sites, and restricted scored production
changes to the named function. Helper-only findings were requested separately.
No prior answers, mutation replacements or test results were supplied.
We checked every archived answer against its local trace and prompt.

| Scope | Earlier range | Recomputed scores | New range | Finding counts |
| --- | ---: | --- | ---: | --- |
| Compare | 55 | 85, 70, 65 | 20 | 3, 6, 7 |
| length | 14 | 70, 74, 75 | 5 | 6, 6, 5 |
| withoutTrailingSlash | 10 | 70, 55, 70 | 15 | 6, 9, 6 |

The second Go and Python answers both printed 75. The shipped balanced
scorer gives 70 and 74. All three Go sessions identified the untested major
difference. They disagreed about multi-digit inputs and component precedence.
The TypeScript rounds varied on repeated delimiters, empty paths and fragment
behavior. Matching totals still hid different findings.

The scope clarification and line inventory changed together. The reduction
in Go spread cannot be attributed to deduplication alone. The TypeScript
spread increased, and the scopes were already known. Keep the workflow
optional. The reports do not establish recall or false-positive rates.

## Reproduction

Run `node scripts/entry-replay.mjs` offline. For opt-in native collection
use the pinned environments and checkout layout in the preceding experiment
with `node scripts/run-semantic.mjs PARENT TOOLS PYTHON --effects`.
The original suite and domain must match before the new evidence is combined.
Use `node scripts/entry-replay.mjs --discover PARENT MODEL` for new authenticated
Codex sessions. Use `--verify TRACE_DIRECTORY` against the private traces of
the archived run. These two commands serve different runs.

The [TypeScript follow-up](decision-panel.md) repeats the URL review and
compares detected edits with reviewed decisions on a fresh scope.
