# Does changing the test guide improve boundary reviews?

The comparison changes only `skills/brooks-test/test-guide.md` between
`ec95cc7` and `0212f03`. The latter commit froze the questions, tests,
observations and gate before collecting answers. Both arms use the same
`gate115-design.mjs` request without traversal hints, the same supplied
contracts and the same balanced scoring rules. Each project gets three
isolated read-only Codex sessions per guide (gpt-6.1-terra, low effort).
Reviewers see source and scoped tests. They propose edits independently
without seeing the measured inventory, verdicts or other answers.

Snappy is a repeat diagnostic with the verify125 inventory. The two new Go
projects exercise a channel payload cap and S2 literal overhead. The SSH
scope includes the complete TestMinPayloadSize on 64-bit. S2 uses only
rows 0–2 of TestMaxEncodedLen, with a characterization contract. Row 1
consults the same helper as production, while row 2 fixes the expected
maximum independently. Results apply only to these slices. They cannot
establish cross-language generalization or absence of other tests.

## Reproduction

Use trusted clones named snappy, crypto and compress under one directory
with the commits in `evals/codex/verify126-projects.json` available locally.
On a 64-bit Go host, run the following from the repository root.

```sh
node scripts/verify126-native.mjs "$clones" > "$clones/replay.json"
cmp "$clones/replay.json" evals/codex/verify126-native.json
node --test scripts/verify126.test.mjs
node scripts/verify126-results.mjs
```

The native runner checks pinned files, a passing original and the expected
outputs before testing each of 60 reviewed substitutions. Two runs produced
identical bytes. No generated answer enters the compiler. Snappy uses the
prior measured data. For a local trace audit pass the private run directory
to the results script. It checks hashes, completed turns, answers and
guide-specific text in tool output. Raw sessions stay private.

## Decision rule

Compare the union and intersection of verified effects across three runs.
An effect includes the obligation and exact changed outputs over the finite
input set. Several edits can produce one effect. The catalog measures a
sample of possible failures, not all valid diagnoses. A caught edit,
unchanged witness or incorrect predicted output is rejected. Unmatched
claims remain pending. Rejected witnesses do not necessarily disprove the
entire finding. The comparison requires complete reports, correct arithmetic,
no lost hits, stable coverage of the frozen catalog, no pending or rejected
claims, consistent diagnoses, and at most five points of spread in raw and
experimental scores, including the existing order checks. Only raw scores
use the shipped deductions. Experimental scores never replace them.

## Observations

All 18 sessions read their designated guide. All reported totals matched
the parsed deductions. Stable counts are intersections, and union counts
include effects seen just once. Each column compares the original guide to
the revision in collection order.

| Scope | Original scores | Revised scores | Stable | Union | Catalog | Pending findings |
| --- | --- | --- | --- | --- | --- | --- |
| Snappy | 80, 85, 85 | 85, 80, 85 | 1 → 2 | 5 → 3 | 22 | 2 → 2 |
| SSH | 75, 80, 80 | 80, 80, 80 | 1 → 0 | 5 → 6 | 7 | 5 → 5 |
| S2 | 60, 75, 55 | 75, 55, 55 | 4 → 5 | 8 → 11 | 17 | 2 → 3 |

**No project passed.** Every pair of tied revised scores had a difference
in verified effects, even before considering pending findings. Neither
arm had a rejection inside the frozen catalog. The pending counts prevent
a conclusion of unchanged false positives.

- **Snappy.** The revised first run correctly calculated 4294967294 and
  4294967296 for adjacent inputs 3681400511 and 3681400512. The strict
  cutoff skips equality. Despite the higher intersection count, the new
  set lost two baseline effects, including one previously stable effect.
  Inspect the final limit independently of the estimate calculation.
- **SSH.** Three scores of 80 covered three different sets of verified
  substitutions. One baseline effect was lost. Comparing the cap alone
  hides differences between narrowed limits and narrowed return values.
  Keep the operand and affected inputs visible in repeated reviews.
- **S2.** The revised first report grouped four pairs of cutoff and
  return changes, while the others split them. Five versus nine warnings
  account for the 20-point range. A cutoff can move while the return
  constant stays correct and vice versa. Require separate discriminating
  assertions when testing the next grouping rule.

### Separate manual follow-up

After freezing the results, a local Go replay of 16 additional reviewed
substitutions across both arms found 15 surviving edits and one caught
edit. These checks do not change the table. For example, the original
guide's second S2 report predicted zero bytes for the size prefix at zero.
The actual expression gives (0 + 7) / 7 = 1. Changing the helper's zero
guard to compare with -1 makes row 0 fail. The revised first S2 report
predicted the correct helper change from 5 to 6 at 4294967295 but described
the divisor as zero on smaller inputs. The quotient is zero there.
Reviewing output tuples alone misses such explanation errors.

Keep this guide experimental. Repeat the comparison on fresh inputs after
testing a rule for independent assertions. Leave production scoring intact.
