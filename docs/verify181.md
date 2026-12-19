# Verify 181 — caller evidence before paired review

## Selection and controls

The [screen](../evals/codex/verify181-screen.json) records 172 distinct
names in two search batches (174 entries including repeats). Prior name
or checkout matches removed 109, cloning failed for five, 35 had no
matching return and 20 were set aside after inspecting candidate sites.
YAML lacked a required module checksum. The scan looked for simple
numeric comparisons supported by the frozen calculator. It cannot
establish completeness or exclude exposure during model training.

The [pins](../evals/codex/verify181-projects.json) cover 330 original
files including 148 Go tests and the JMESPath compliance fixtures.
Two clean copies of each project ran go test -count=1 ./... with Go
1.27.5 on darwin/arm64. Overlays isolated each edit and traced the
scoped call. Inversion broke both scoped assertions. Independent QA
checked the suite logs and public outputs before collection. Both
copies produced identical public tables and stacks. The tests establish
coverage gaps for isolated changes, without implying upstream defects.

* [Plush](https://github.com/gobuffalo/plush/tree/32d1a9ac7c1471d83aed9679d2babc849a5d7fb6)
  initially used a single equality subtest. The nonzero guard failed
  math_test.go:216 and stalled in the VM package. That process was
  stopped. The pilot hashes, failures and termination remain separate.
  Before freezing, the mixed numeric test became the scope. Its ten
  signed comparisons reach (0,0), (-1,0) and (3,3). The full suite
  covers 20 tested packages. Six test failures refute greater-or-equal.
  The left-zero exemption survives. Default Render through the interpreter
  changes a hold to release for an active account with zero paid and
  one due. The client uses signed adjustments and mixed integer widths.
  Inactive accounts stay on hold across all 16 combinations.
* [Go JMESPath](https://github.com/jmespath/go-jmespath/tree/b0104c826a24d7c202da8e1dbfb9ea4cfa35d774)
  uses the first age sort at functions.json:617. A trace marker on
  Search separates its eight comparisons from the later stable tie
  case at line 737. That sibling assertion rejects both tie relaxations.
  Five edits survive. The public client filters inactive bids, converts
  priority strings, stably sorts and selects the winning ID. A negative
  adjustment is valid. The second eligible row supplies the left operand.
  Disabling it leaves one eligible row and masks all 64 comparisons.
  For enabled rows, tightening the comparison leaves B ahead of A at
  (0,1). A guard on the right operand also changes the winner at (-1,0).

Each clean public result matched its instrumented counterpart. Public
reference clients were written for this experiment. These are assisted
reviews of two library decisions with domain-specific clients. The
model saw original source and tests, scoped controls, the grid and
frozen instructions. It did not see the clients, labels or peer reports.
Repeated sessions do not add independent projects.

## Paired results

Three rounds per project used Codex CLI 0.179.0 with gpt-6.3-astra at
low effort. Both arms delivered 6/6 strictly with no host recovery.
Repeated scores were constant within each arm and project. All paired
gaps reached five points. The [archive](../evals/codex/verify181.json)
keeps each final answer, receipt evidence, usage and raw trace digest.

| Project / round | Score Exact → Retry | Total Exact → Retry | Uncached Exact → Retry | Both fell |
| --- | --- | --- | --- | --- |
| Plush 1 | 94 → 89 | 108072 → 154773 | 28137 → 13816 | No |
| Plush 2 | 94 → 89 | 109222 → 161394 | 19998 → 11960 | No |
| Plush 3 | 94 → 89 | 112663 → 132748 | 21262 → 12883 | No |
| JMESPath 1 | 90 → 85 | 82987 → 114815 | 18579 → 12909 | No |
| JMESPath 2 | 90 → 85 | 80362 → 103403 | 17336 → 14261 | No |
| JMESPath 3 | 90 → 85 | 81148 → 77622 | 17490 → 11141 | Yes |

An independent reviewer read all twelve reports under masked filenames.
Neither arm made an explicit false whole-suite claim. Generalizing the
scoped findings would include nine refuted edits per arm, the same three
distinct edits. The offline classifier excludes them from whole-suite
credit while keeping the original reports intact. This measures parity
on this panel. It does not fix the raw regression in Verify 179.

* **Effective inputs.** Retry adds (0,1) for Plush in all three rounds.
  Exact already exposes the same exemption with (0,-1), even though
  it describes a different edit. JMESPath adds no inputs. Neither
  project exposes a previously undetected omission. No losses occurred.
* **Named omissions.** Plush improves from 0/3 to 3/3 and JMESPath from
  3/15 to 6/15. Retry adds the zero exemption and the left nonzero
  guard respectively. All six gains name changes already exposed by
  Exact inputs. Across distinct behaviors the gain is from 1/6 to 3/6.
  Only explicit findings tuples count. A remedy alone earns no credit.
* **Caller checks.** Supplemental Render probes with signed, unsigned
  and literal zero against neg detect both Plush edits. Zero against
  u64one isolates the exemption. The original sort_by expression uses
  identifiable records with numeric age fields. Descending ages 2,1
  expose tightening and 2,0 or 10,0 expose the zero guard. Two equal
  age records expose the refuted relaxations. These post-review probes
  remain outside the predeclared grid and denominators.
* **Cost.** Full turn input plus output rose 29.6% from 574,454 to
  744,755. Subtracting cached input gives 122,802 to 76,970, down
  37.3%. Cache conditions were uncontrolled. Joint checks rose from
  six to eleven. All three Retry Plush sessions rejected an initial
  header and the second rejected another finding format. JMESPath
  round two used one joint check on each side and still cost more.

Keep Retry frozen and official scoring unchanged. Only one pair reduced
both costs. Investigate header compliance and repeated reads separately
before testing a new candidate.

## Replay

The frozen historical gates remain 62/62, 58/58, 111/111, 48/48 and
39/39. The last includes host evidence with 20/39 in Exact reports.
Archives 173–179 reproduced byte for byte. Run the offline checks with
`node --test scripts/verify181.test.mjs` and
`node scripts/verify181-results.mjs`. Pass the original first directory
to the latter to recheck raw sessions and both sets of pinned suite logs.

For a separately authorized repeat, prepare clean first and confirm
directories with checkouts by basename at the pinned commits and cached
Go dependencies. The first loop executes upstream code. Only the final
command starts live model sessions.

```sh
for root in first confirm; do
  node scripts/verify181-clients.mjs "$root"
  for i in 0 1; do node scripts/verify174-suite.mjs "$root" "$i" callers; done
  node scripts/verify181-remedies.mjs "$root"
done
node scripts/verify173-run.mjs first freeze callers
node scripts/verify173-run.mjs first live callers
```
