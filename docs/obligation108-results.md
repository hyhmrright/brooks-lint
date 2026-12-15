# Public obligations and actual counterexample outputs

[Protocol](obligation108-protocol.md) and inputs were frozen in tree
5a744a7d551e84d24785649a62ca4a988821ddda before launching sessions.
Commit 930d586 records that tree. Analysis was implemented during collection.
These repositories were absent from previous evaluation manifests. Model
training exposure is unknown. The comparison uses three isolated sessions
per arm for each of three entries. Both arms used brooks-test. Only the
assisted arm received the obligations and AST checklist.

## Frozen results

All 18 reports parsed with correct arithmetic. No project passed every gate.
Each pair below gives blind then assisted results. Direct coverage uses
the finite supported inventory only. A match means the assertion identified
a surviving edit at the specified line with both stated outputs.

| Project | Inputs | Cumulative direct duties | Three-round direct duties | Raw spread | Adjusted spread |
| --- | ---: | --- | --- | --- | --- |
| govalidator | 9,261 | 2 → 1 of 3 | 0 → 0 | 10 → 5 | 15 → 10 |
| python-stdnum | 11,110 | 2 → 3 of 4 | 2 → 0 | 15 → 10 | 15 → 15 |
| Mantine | 4,022 | 1 → 3 of 3 | 1 → 1 | 10 → 10 | 10 → 5 |

Go lost the interior hit under strict matching. Python lost stable doubled
term and remainder matches. Two pairs of equal assisted adjusted scores
concealed different direct duty sets, one each in Python and TypeScript.
Pending claims keep their original deductions, which can duplicate a
measured duty. The Python scope covers just one direct decimal doctest.

## Scoring sensitivity

Native baselines passed all scoped tests and agreed with independent oracles.
The base table had 10 applicable surviving edits, four caught controls and
three with unchanged output. Expanding to 19 survivors left the identities
and scores of all ten measured duties intact.

| Project | Per-edit score before → after expansion | Per-duty score | First duty repaired | All repaired |
| --- | --- | ---: | ---: | ---: |
| Go | 85 → 70 | 85 | 90 | 100 |
| Python | 80 → 60 | 80 | 90 | 100 |
| TypeScript | 85 → 75 | 85 | 90 | 100 |

The last two columns simulate adding exact baseline assertions to the base
matrix. A repair may catch edits for multiple duties. A duty needs a
surviving witness. Absence of a witness says nothing about completeness.
The assigned duties are human choices. These data support invariance to
extra witnesses within a duty and do not calibrate its absolute severity.
Full reports remain sensitive to pending claims and inventory coverage.

## Exploratory proposal replay

After collection, a maintainer-side review translated all proposed edits
to fixed source substitutions. The harness executes only reviewed constants
against pinned sources. It checks scoped assertions and compares both native
outputs with each of 79 examples. One Python pair explicitly demonstrates
an unchanged output and serves as a negative control. Of the 78 proposed
counterexamples, 74 survived as stated. One blind Python proposal preserved
the output because reversing an odd-length input preserves weight parity.
Three assisted edits failed original tests, one in Go and two in TypeScript.
This is one unsupported example out of 32 blind and three out of 46 assisted.
The no-increase goal failed on these samples.

Line and input matching with a correct original output credited 28 examples.
Checking the changed value credited 27. The excluded Python false result was
valid for its own edit but differed from the inventory's numeric 10. One
of the 27 remaining matches was spurious. Replacing the whole-hour condition
with divisibility into 1440 changed 300 to 60 as predicted, yet returned
90 for the existing 90-minute input where the test expects 60. Executing the proposed change vetoed it.

The exploratory ledger classifies reviewed examples against the public
duties, with Python-specific rules for digit position, weighting, folding
and remainder. It adds verified duties to the base evidence, excludes rejected
examples, and keeps the original T1 deductions. Independent assisted spreads
were 0, 0 and 5. The Python scores of 80 still hide different direct sets.
Mantine's three assisted scores were 79, 84 and 84. Carrying earlier verified
duties within that arm yields 79 each time, with only rounding rediscovered
in round three. These are post-collection results. The original gate remains
failed. No default behavior or release changes follow from this experiment.

## Reproduce

Run `node scripts/obligation108-panel.mjs` for hash-pinned offline replay.
Use `--execute DIR` with trusted clones named govalidator, python-stdnum and
mantine at the commits in evals/codex/duty108-projects.json. This executes
adapted upstream code locally. Inspect it first. Provide Go, Python 3
(optionally via BROOKS_PYTHON) and an absolute BROOKS_TEST_TYPESCRIPT
compiler path. Use `--verify DIR` to additionally verify original private
Codex traces under DIR/blind and DIR/assisted. Offline checks cannot
authenticate the local trace contents or judge the manual translations.
