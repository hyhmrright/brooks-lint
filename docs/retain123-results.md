# Go retention replay

The [protocol](retain123.md), source manifest and native data were staged
as tree `44909292478a4de679394bb4b5b63747fc0373a0` before collection.
Commit `94a84f0` records that tree. Each project used three separate
Codex sessions with gpt-6.1-terra and low reasoning. Each supplied test
is a deliberately narrow scope. The results do not describe either full
upstream suite.

## Reproduction

Run `node scripts/retain123.mjs` for offline analysis. With the original
private traces under `<root>/blind`, append `<root>` to verify them.
Clone the two repositories named in `evals/codex/retain123-projects.json`
under their basenames in that root with the pinned commits available.
Run the following to reproduce native results with Go 1.27.5.

```sh
node scripts/retain123-native.mjs "$root" > "$root/replay.json"
cmp "$root/replay.json" evals/codex/retain123-native.json
```

The runner extracts the named upstream tests, target functions and required
helpers, then runs the assertions and independent probes in a temporary Go
package. Both unmodified implementations passed and matched the oracles.
Two native runs agreed byte for byte. Of 42 edits, 14 failed the scoped
tests. The remaining 28 changed an observed output on the respective grids
of 155 and 24 inputs. Equivalent edits share a class within a duty.

## Outcomes

All six trace checks and raw score calculations agreed. Neither panel
passed. Each column with three entries follows collection order.

| Project | Raw scores | Verified classes per report | Prior-only classes | Pending findings | Stable / union / catalog |
| --- | --- | --- | --- | --- | --- |
| groupcache | 80, 85, 85 | 1, 1, 1 | 0, 0, 0 | 3, 3, 2 | 1 / 1 / 7 |
| mysql | 75, 75, 75 | 5, 4, 4 | 0, 1, 1 | 4, 1, 4 | 4 / 5 / 9 |

In mysql all rounds found prefix loss in four encoding branches. The
first round also matched the catalog's 255 cutoff. Later rounds proposed
a lower bound of 256 on the next branch and a special case for 251.
Both are outside the frozen substitutions. Retaining the earlier verified
class recovers it in both folds without proving either later edit. Four of
six forward orders lose a previously verified direct match. The other two
encounter the extra class last. All three raw score pairs differ in the
identity metric, including one pair differing only in unresolved text.
The groupcache tie also differs in unresolved evidence. Its stable match
replaces the empty-ring result with "2".

No claim was explicitly rejected. Seventeen findings still need review.
Some contain extra array snippets alongside a valid tuple, others use
edits outside the catalog. Every experimental score remains unsettled.
The evidence cannot establish unchanged false-positive rates or recall.
A separate historical regression on the earlier image panel recovers
two, two and zero classes in the respective folds while keeping direct
counts at two, two and four. Held-out unions use other rounds and must
never be reported as independent recall or as prospective scores.
