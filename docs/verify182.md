# Verify 182 — fixed header and batched caller reads

Keep Retry frozen. Batch is an experimental prompt only. It supplies a
literal Mode line, puts provisional wording in the map and asks for one
numbered read with Setup and the brief. For Lua it includes the call
and thread dispatch lines. Both arms use identical controls, calculator
locks and tuples. The existing gate rejects both decorated Mode lines
observed on Plush. No validation or scoring rule changed.

## Reference before collection

The [screen](../evals/codex/verify182-screen.json) retains 327 attempts
across four batches and 301 case-insensitive names. There were 175 prior
or repeat exclusions, 26 checkout failures, 86 without a simple return,
33 set aside after inspection, five further exclusions and two selections.
The search used a narrow Go comparison pattern. Clone failures include
local name collisions. The prior check covers archived names and local
worktrees only. Model training exposure is unknown.

Lancet failed trigonometric examples, Shopify go-lua failed vet and lacked
Lua fixtures, pkglint failed relative path tests and tablewriter had
unordered map inputs and failing color tests. Canvas passed its baseline
but was set aside after inspecting the winding controls. The pilot hashes
include a broader equality scan and an initial Lua inversion that failed
earlier in the file. The final scoped inversion targets line 73 only.

[Source pins](../evals/codex/verify182-projects.json) cover 521 original
text files, including 127 Go tests and 159 Lua files. A non-UTF-8 benchmark
file (benchmarks/extra/life.lua) remains in both full checkouts and is
excluded from the text prompts. No source or test was rewritten for
review. Go overlays were confined to reference checks. Two clean copies
per project reproduced all 20 full-suite runs, including baselines,
and the same public outputs and traces. Independent QA verified the
mixed reference sets before the first model call. Each experiment client
tests a library decision in an application scenario. These clients are
new and unseen by reviewers. They do not establish an upstream defect.

* [Structured merge](https://github.com/kubernetes-sigs/structured-merge-diff/tree/560aaa513ea735bf59e6011feecd5388e2dfeae9)
  compares a nested policy list with a float and an integer delta through
  value.Equals. Float-3 tests equal values in both directions. Inversion
  fails the original assertion. Two zero exemptions survive and each
  changes three of 16 enabled comparisons. The other three edits fail
  sibling tests including Float-1 and TestSerializeV1.
* [GoLua](https://github.com/arnodel/golua/tree/e37bc41643f96703aa62e4e6da2d2fa43d0eb09f)
  checks a booking window with signed offsets and nonzero deadlines.
  Call1 executes a numeric loop with default step and a fractional
  deadline rounded down. The client breaks on the first available slot.
  It checks admission only. The original for.lua:73 also tests advance,
  reaching (1,1) and (2,1), with the overflow check short-circuited.
  Inversion fails line 74. The nonzero guard survives and changes (0,-1)
  and (0,-2) among 20 inputs. Two other edits fail original assertions.
  Both projects also passed disabled controls on every input.

## Three rounds

Codex CLI 0.179.0 used gpt-6.3-astra at low effort. The [archive](../evals/codex/verify182.json)
includes all 18 scheduled turns. The provider rejected Lua Exact 1 and
Batch 3 after five and two commands. Neither returned usage. Keep both
failures in strict denominators and leave their costs unknown. Exact
merge 2 combined a source read and joint check, which the frozen receipt
recognizer rejects. Strict counts were Exact 4/6, Retry 6/6 and Batch 5/6.
All returned scores were 95 for Exact and 90 for both other arms.

Each cell gives uncached / full tokens including retries. Cache conditions
were uncontrolled. The last column compares Batch with frozen Retry.

| Project and round | Exact | Retry | Batch | Both fell |
| --- | ---: | ---: | ---: | --- |
| Merge 1 | 16378 / 99890 | 9821 / 74831 | 9634 / 74239 | Yes |
| Merge 2 | 16993 / 78237 | 9940 / 89670 | 14550 / 54744 | No |
| Merge 3 | 16519 / 123512 | 12595 / 114716 | 10200 / 76496 | Yes |
| Lua 1 | unavailable | 17779 / 82449 | 13161 / 102499 | No |
| Lua 2 | 18633 / 151410 | 12875 / 101025 | 18296 / 83966 | No |
| Lua 3 | 16643 / 78727 | 21810 / 120950 | unavailable | Unknown |

Both metrics fell against Exact on four measurable pairs, three strictly
comparable. Against Retry only two of five fell together. No complete
six-pair cost total is available. Retry and Batch each made one joint
attempt per delivered report with no header failures. Each had one
completed turn with repeated output blocks. Both repeated a guide read.
Batch had no follow-up project reads in completed sessions. Retry also
needed no follow-up project reads on the five matching turns. This panel
does not establish a reduction in retries or caller rereads.

Independent review of 16 masked reports found no explicit false whole-suite
claim. Generalizing scoped edits would include three refuted edits per
merge report for Batch and Retry against two for Exact. Lua has one
per report across all arms. These refuted edits receive no recall credit.

* **Effective inputs.** Batch adds none over Retry. Against Exact, Lua
  round two adds (0,-1) and exposes the guard. This is the only strict
  matched Lua round against Exact. Merge exposes the left exemption with
  (0,1) and (0,-1) in every report. The added (0,0) is ineffective.
* **Body recall.** Across five strict Batch versus Retry pairs, both
  name 2/8 surviving behaviors counted per round. Both name the Lua
  guard each time and omit both merge exemptions. The Lua gain over
  Exact is on a new input. No gain names an omission already exposed
  by earlier inputs. Only Findings tuples count.

Keep the candidate off main. A future experiment should check the
extra history edit against sibling assertions before inclusion, with
a separate blind panel and the same strict delivery gate.

## Replay

Run `node --test scripts/verify182.test.mjs` and
`node scripts/verify182-results.mjs` offline. For a separately authorized
repeat with clean pinned first and confirm checkouts and cached modules,
the following commands execute upstream Go code, then freeze the manifest.
Only the live step calls the model.

```sh
for root in first confirm; do
  node scripts/verify182-clients.mjs "$root"
  for i in 0 1; do node scripts/verify174-suite.mjs "$root" "$i" batch; done
done
node scripts/verify173-run.mjs first freeze batch
node scripts/verify173-run.mjs first live batch
```

The original raw replay uses `node scripts/verify182-results.mjs first`.
It checks archived hashes including run-specific test durations. A fresh
repeat needs separate log pins after checking assertion identities.
