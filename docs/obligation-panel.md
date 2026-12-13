# Score stability under evidence-based grouping

A stable score is useful only if discovery still finds the gaps. This
experiment keeps raw scores, measured hits and proposed group membership
separate. It leaves the default Health Score unchanged.

## Design

Four pinned scopes received three independent Codex sessions per arm
(gpt-6.1-terra, low reasoning). Goutil and Valibot repeat the high-spread
[alias review](alias-panel.md) prompts, including the runtime dataset
convention. Two previously unseen repositories test other domains.
jpillora/backoff computes retry delays. unjs/scule splits identifiers.
Every session covers T1–T6 and sees the source decision list. No session
receives mutation outputs, prior reports or an expected score.

The first 24 sessions use the guide at 4795656. The control follows the
existing protocol. The second arm explicitly asks for a table of promises,
outcomes and corrective assertions before reporting. The artifact name
`stable` identifies this instruction only. Six reports from the previous
experiment are replayed separately and never counted as fresh sessions.

## Evidence and limits

- Run the original scoped tests and unchanged implementation before
  executing trusted edits on temporary snapshots. Use JSON values as
  arguments. Unsupported examples, including unsafe integer literals,
  stay visible. Go delay results use decimal strings to avoid rounding.
- For each T5 example compare both expected outputs with execution.
  Count each surviving, distinguishable edit once per round and once in
  the three-round union. A hit means an assertion detects an edit. It
  does not prove which implementation change caused the reported defect.
- Map the report's candidate ID to the frozen source line. Require all
  executable spans of a finding to match one reviewed obligation at that
  decision. Merge only same-grade findings for that obligation within
  this project and revision. Preserve finding references and every claim.
  The adapter supplies the decision and repair categories. Matching within
  those categories is automatic. This is a candidate reconciliation for
  review, not a general semantic equivalence proof.
- Keep unmatched, conflicting and non-T5 findings at their original
  deductions in the grouped comparison. The separate supplemented
  sensitivity calculation adds a hypothetical warning per missing
  obligation found by source probes. It can overlap unresolved claims.
  Neither comparison replaces a reviewer's decision. Incomplete reports
  withhold all spreads.
- Retain the ordinary balanced weights throughout. Measure spread as the
  maximum minus minimum over three scores. A tied total can hide different
  findings. The same reports and witnesses feed both raw and grouped
  calculations, so grouping alone cannot improve measured recall.

## Initial panel

| Scope | Control scores | Control grouped | Extra prompt scores | Extra prompt grouped | Control / extra prompt union |
| --- | --- | --- | --- | --- | --- |
| Goutil | 69 / 70 / 54 | 84 / 80 / 79 | 75 / 84 / 84 | 80 / 84 / 84 | 10 / 10 of 15 |
| Valibot | 45 / 65 / 60 | 75 / 80 / 75 | 85 / 80 / 80 | 85 / 80 / 80 | 13 / 11 of 17 |
| backoff | 69 / 55 / 54 | 69 / 55 / 59 | 55 / 39 / 60 | 55 / 39 / 60 | 7 / 8 of 8 |
| scule | 70 / 70 / 81 | 70 / 70 / 81 | 65 / 45 / 70 | 65 / 45 / 70 | 5 / 5 of 5 |

Historical Goutil spread fell from 20 to 5 and Valibot from 30 to 5
under grouping. Both fresh controls reached 5 as well. The extra prompt
lost two Valibot hits. It increased spread on both new projects.
In backoff, removing the overflow guard survived but produced no
distinguishing output here. Keep that edit unresolved outside the eight.
Results involving float-to-integer overflow may vary by platform.

## Reproduction

Run `node scripts/obligation-panel.mjs` offline or add `--expanded`
for the follow-up. Use `--verify CONTROL_DIR STABLE_DIR` to check
private traces. The expanded mode takes a third GUIDE_DIR. For fresh
opt-in runs collect each arm with `--discover PARENT control MODEL`
or `--discover PARENT stable MODEL`. The guide arm uses control
instructions on the revised checkout. Historical comparison requires
the matching guide revisions.

For execution, PARENT contains trusted clones named goutil, valibot,
backoff and scule with the pinned commits available. Use Python 3.13,
Go with the Goutil dependencies already cached, and an absolute
BROOKS_NODE_MODULES directory containing Vitest 3.2.4. Set BROOKS_PYTHON
to the Python executable. The adapter runs Goutil TestStringToBool,
49 Valibot runtime tests, ten backoff tests including wrapper and jitter
checks, and 63 scule runtime cases. The injected probes use deterministic
inputs with jitter disabled. No TypeScript type checking is implied.
Temporary directories are not execution sandboxes.

```sh
node scripts/obligation-panel.mjs --execute PARENT > first.json
diff -u evals/codex/obligation-observations.json first.json
node scripts/obligation-panel.mjs --expanded --execute PARENT > second.json
diff -u evals/codex/obligation-expanded.json second.json
```

Append the two or three printed trace directories to the corresponding
execution command to measure new reports. Frozen observations include
inputs, baseline results, test failures and sparse output changes.

## Follow-up and adoption decision

After the initial sessions we added 11 backoff changes and seven scule
changes for missed combinations of defaults, caps, custom separators
and repeated transitions. These edits were informed by earlier reports.
We then collected 12 independent sessions using the original control
prompt and a proposed guide paragraph. These are fresh sessions on
known projects. The expanded comparison reruns all arms on the same
larger input domain. Never compare denominators between catalogues.

| Scope | Control union | Trial guide union | Trial raw | Trial grouped |
| --- | --- | --- | --- | --- |
| Goutil | 10/15 | 7/15 | 69 / 69 / 74 | 79 / 79 / 74 |
| Valibot | 13/17 | 10/17 | 80 / 75 / 80 | 80 / 85 / 80 |
| backoff | 15/19 | 17/19 | 55 / 55 / 64 | 60 / 55 / 64 |
| scule | 9/11 | 10/11 | 65 / 60 / 63 | 70 / 65 / 68 |

All 36 fresh reports agreed with the arithmetic check. Only three guide
scopes had grouped spread at most five. All four missed some individual
edits detected in the corresponding control, including the two scopes
where total hits increased. Keep the existing guide. To reproduce the
trial guide in an isolated checkout, insert the contents of
`evals/codex/obligation-guide-insert.md` and a blank line immediately
before “Before scoring, build a working inventory” in test-guide.md.

Use the control discovery reports for the primary comparison and apply
grouping afterward. The output lists lost and gained edit IDs and a
review queue of generated inputs, baseline results and changed results for
missing edits. This queue is based on a finite reviewed catalogue. The
generator can reach all 62 distinguishable survivors on the expanded
panel by design. That is a coverage control, not autonomous model recall.
The overflow omission remains unresolved. Confirm the contract and
corrective assertion before promoting any candidate into a real finding.

The [independent scoring experiment](ledger-panel.md) repeats the two outliers and adds capacity accounting and object classification.
