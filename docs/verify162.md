# Joint delivery on original project files

Keep #125 in draft. The formal score, weights and thresholds stay unchanged.

## Collection

Each arm used three isolated low-effort GPT-6.3 Astra CLI sessions per
project with the verify134 request. The reviewer received complete files
from the pinned Git objects, including the original tests. The runner
rechecks every delivered file hash and source anchor. No adapted bodies,
test substitutions, answer keys, prior reports or host controls appeared
in the prompt. The host checked the supplied examples with the existing
closed evaluator. Project code was never executed.

| Project | Scope | Prior exposure |
| --- | --- | --- |
| TheAlgorithms/Python | Two is_safe doctests, 1,225 coordinate and dimension combinations | Known |
| motiondivision/motion | All three clamp assertions, including both excursions | Previously excerpted |
| anthonynsimon/bild | All four TestClamp rows, including different bounds | Previously excerpted |
| mahmoud/boltons | Both two-bound equality chains in test_clamp_examples | New |
| shopspring/decimal | All three GreaterThanOrEqual assertions in TestDecimal_Equalities | New clean control |

The decimal control was added after the first four projects and before
the targeted repeat. It covers each possible Cmp outcome. The maintainer
selected the inputs and saw the sources. Independence here refers to
separate reviewer contexts. The results cannot establish whole-project
quality or transfer to arbitrary business logic.

## Delivery

Freeze the host configuration and calculator with freezeReplay before
review. The opt-in runner prepares strictDelivery before each panel and
writes accepted.md only for a successful receipt. The strict rate needs
both a successful observed source command and independent host replay
of the same final answer, including matching digest, score, groups and
empty issues. Trim only the outside whitespace as in the CLI session.
Keep internal whitespace exact. A stale digest with otherwise matching
evidence permits one independent CLI retry. Record recovery separately.
Never count it as strict. Missing checks and unsupported grouping block
delivery. Ordinary chat clients need host integration for enforcement.

The baseline used 50a22c7. Its checks were reconstructed from original
traces. The candidate extended the compact workflow to numeric guards,
nested limits and integer products. The followup added interior probes
and regrouping via a temporary history key. The batch arm shortened
context reads and explicitly replaced individual proposal checks with
one batch. The last two arms are development repeats on known failures.
No rejected answer was removed or rewritten.

The baseline matrix review combined distinct routes by contract. One
candidate bild report split fallback changes by input and switched to
explicit rows. Both failed source grouping. Route identity alone cannot
settle how many independent contract obligations deserve a charge.

## Reproduction

Use the committed records for offline comparison. The trace hash binds
the private event stream. Saved calculator outputs allow a receipt check
but cannot authenticate that stream. Extraction recognizes only observed
CLI pipelines ending at the bundled calculator. Other shell forms need
independent inspection. Never run commands extracted from a trace.

```sh
node scripts/verify162-results.mjs evals/codex/verify162.json
node --test scripts/verify162.test.mjs
```

For an explicitly authorized new run, put each pinned checkout under its
repository basename in a fresh ignored directory. Use the reviewed locks
from verify162.json with the same calculator and config. Verify the skill
revision separately. The lock covers calculator files and controls, not
the host wrapper or prompt. This launches 15 live sessions.

```sh
node -e "console.log(JSON.stringify(require('./evals/codex/verify162.json').locks))" > "$root/locks.json"
node scripts/verify162-run.mjs "$root" repeat
```

The collect command in verify162-results.mjs requires the four original
arm directories and their private traces. It compares all candidate
receipts and accepted files again using the current host code.

## Results

| Arm | Strict | Largest spread | Valid examples | Paired losses | Input + output | Less cached input |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Base | 14/15 | 15 | 79 | 0 | 3,048,174 | 334,173 |
| Candidate | 14/15 | 10 | 76 | 6 | 3,183,386 | 346,254 |
| Followup | 15/15 | 0 | 87 | 2 | 3,213,748 | 335,734 |
| Batch | 15/15 | 0 | 92 | 4 | 3,105,109 | 346,862 |

No retry contributed to any pass. The digest recovery path has offline
regression coverage only. All 334 recognized examples replayed, including
examples in rejected answers. Every decimal control scored 100 without
findings. This is limited evidence about false positives. It cannot
validate all prose, severity decisions or independent charges.

| Project | Base scores | Candidate | Followup | Batch | Batch tokens vs base |
| --- | --- | --- | --- | --- | ---: |
| Python | 70/55/55 | 55/55/45 | 45/45/45 | 45/45/45 | −7.6% |
| motion | 95/95/95 | 95/95/95 | 95/95/95 | 95/95/95 | +33.4% |
| bild | 89/89/89 | 89/89/84 | 89/89/89 | 89/89/89 | −25.7% |
| boltons | 95/95/95 | 95/95/95 | 95/95/95 | 95/95/95 | +7.9% |
| decimal | 100/100/100 | 100/100/100 | 100/100/100 | 100/100/100 | +22.4% |

A paired loss is a distinct baseline output vector missing in the same
project and round. Each vector fingerprints original and changed outputs
over the full ordered domain. Include valid examples even in rejected
drafts. All arms retained all 24 baseline vectors when pooled by project.
In batch, bild lost three paired vectors and boltons lost one. Equal
diagnosis digests masked three different evidence sets in bild and two
in boltons. Positive interior coordinates exposed equality substitutions
independently of the last valid row and column. That changed matrix
findings across arms despite zero spread within the last two arms.

Batch reduced total tokens by 3.4% versus followup but used 1.9% more
than base and 3.8% more excluding cached input. Concurrency, cache state
and output length varied. These CLI counts do not measure billing.
Keep the changes experimental. Require new untouched holdouts, independent
adjudication of obligations and paired evidence retention before promotion.
