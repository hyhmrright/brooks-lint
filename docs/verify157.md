# Single cutoff replay and context experiment

Frozen design before collection. Repeat the verify156 Iris context fixture
with its original prompt, controls, full domain and threshold probes.
Cross gpt-6.1-terra and gpt-6.3-astra at low reasoning with sequential
versus batched, selective skill reads. Three isolated rounds per cell.
Both arms have identical calculators and witness text. Only the SKILL.md
read instructions differ. Project instructions are disabled in all arms.

Require the tie, neighboring limit and fixed limit witnesses, split by
required acceptance and rejection. Count missing reports as failures.
Require all controls preserved, no incorrect examples, joint host acceptance,
matching interactive draft digest and a score range at most five.
Record input including cached tokens plus output. No release or scoring
decision from development repeats.

## Scope and verification

The other checkout's study at research/domain-packs revision 46e7c37
measured a broader six-skill rewrite on different tasks with high reasoning.
This study ports its batching and selective reading ideas only. It retains
all four setup references and the existing test guide. Compact reads the
opening, decision and final report sections of witness.md together and
fetches other sections as needed. Full requests sequential setup and
the whole witness reference. These are instructions, not enforced token limits.

Use the verify156-context.json file hashes and request from verify134-design.
Run Codex CLI 0.176.0 in isolated read-only sessions. Each round starts
all four cells concurrently. Pin controls to verify156-controls[0] with
ast.probes set to threshold. Handler registration is checked by static
inspection and never used as a direct predicate assertion. The calculator
tests an inclusive boundary, a shifted cutoff and a fixed minimum against
the direct control. Go replay independently checks all 12 legal pairs
for the original and three generated bodies.

The separate AGENTS.md comparison uses Astra at low reasoning, no skills,
project instructions enabled and a single read-only release question.
Alternate old/new order across three pairs. The prompt and answers are
in [the study records](../evals/codex/verify157.json). All six responses
kept the hold, required explicit authorization, verified the exact main
revision and required release:ci. None invoked a command. Totals fell
from 45,980 to 33,574 tokens (27.0%). This only measures that question.

Offline reproduction from repository root with private logs and pinned
checkouts where indicated:

```sh
node --test scripts/verify157.test.mjs
node scripts/verify155-native.mjs _workspace/verify156 threshold
node scripts/verify157-traces.mjs _workspace/verify157 | cmp - evals/codex/verify157.json
```

## Results

| Model and read instructions | Scores | Host accepted | Matching --joint digest | Task tokens |
|---|---|---:|---:|---:|
| Terra full | 90/90/90 | 3/3 | 2/3 | 845,105 |
| Terra compact | 90/90/90 | 3/3 | 3/3 | 714,201 |
| Astra full | 90/90/90 | 3/3 | 1/3 | 664,202 |
| Astra compact | 90/90/90 | 3/3 | 0/3 | 575,390 |

Compact used 15.5% fewer tokens on Terra and 13.4% fewer on Astra in
aggregate. In the third Astra pair compact cost more. These counts include
cached inputs and output, with no price weighting. Both models returned
the same two warnings and three verified examples in every round.
The earlier context repeats scored 95/90/85 with the same three changes,
and none passed the old host gate. This iteration changed discovery,
grouping and instructions together. It cannot isolate their contributions.

Astra sometimes passed a complete draft inside JSON without --joint.
The initial experiment retains the original 6/12 interactive result.
After collection we added digest output for complete source JSON and
replay of historical supplemental edits. Three fresh compact Astra
follow-ups all scored 90 and matched both the host and interactive
digest (JSON or --joint), using 549,494 tokens total. The final handling
of newly caught historical edits was tested offline. All 15 reports
replayed against the final host. No format-only checks count.

The 46 examples cover three distinct finite output vectors. Astra follow-up
round two added a fourth substitution (`>= min + 1`). It matches `> min`
on all 12 pairs and remained in the acceptance finding without another
deduction. The reports
show no missing required witness or invalid tuple here. The study has no
fresh projects, no independent false-positive estimate and no evidence
that other contracts should use these groups. Mixed-direction changes
and unsupported expressions require review. Do not change score weights
or extrapolate savings to other tasks.
