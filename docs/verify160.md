# Endpoint discovery and evidence grouping

The release remains on hold. The balanced weights, severity rules and
score calculation are unchanged. The comparisons below are conditional
on small, explicitly enumerated contracts and partial test suites.

## Collection

We collected three independent ephemeral Codex turns per cell using
GPT-6.3 Astra at low effort. Each session saw the pinned source and test
excerpts with original line numbers, the six local skills plus verification,
and the same unassisted request from verify134. No previous answer, host
configuration, mutation list or reference verdict was supplied. The model
could use the bundled read-only calculators. Projects were chosen and
inspected by the maintainer before collection. Blindness applies to the
review sessions. There was no independent human adjudication.

The baseline is 6fa6469. The first candidate added fallback probes,
T1 guidance on self-explanatory assertions and instructions to reuse
TypeScript reads. The new panel and the two repeats used frozen copies
of both arms. Later diagnostic runs used separate copies. We kept every
original answer, including those rejected by the host. A reported score
in such a row is a draft observation only.

- Manim and Motion repeat the verify159 integer doctest and midpoint
  excerpt. A constant shift fails the existing check. Tightening only
  the fallback at one end survives. Both endpoint edits support a
  single preservation finding alongside high and low clipping.
- Bild uses two rows from the upstream clamp table. The Go parameters
  shadow min and max, so generated edits must avoid calling them.
- CPython uses the upstream calendar.isleap test method. Its four
  equality checks distinguish Boolean results through Python's 0/1
  equality. The two missing decisions are 1900 and 2004.
- Remotion uses the previous-keyframe caller. Only frames 10 and 90
  must pass the predicate to preserve the supplied assertions. Omitting
  30 has no effect on the selected previous frame in these checks.
  The experiment covers substitutions in the predicate only.

The host separately verified the complete Markdown, all mandatory edits,
grouping and arithmetic. An interactive check requires a successful
calculator command with the final answer digest, score and empty issues.
It can disagree with the host if a session selects a different type or
control set. The evidence metric replays every valid substitution on all
declared rows. It distinguishes an explicitly shown input from an input
affected by an edit shown elsewhere. Neither metric certifies the prose,
a complete repository, or all possible failures.

## Differential checks

Native Go, isolated Python and Node replay of the pinned function bodies
confirmed 14 surviving edits out of 36 on the two repeats and 23 of 51
on the three new projects. Only trusted generator output was executed.
TypeScript bodies used here are valid JavaScript. This does not check a
TypeScript build. The blind replay compares tuples independently of group
labels. Fully asserted domains and partially repaired endpoints are
separate offline controls.

## Reproduction

Use the revisions and SHA-256 file digests in
`evals/codex/verify160-projects.json` and the last two projects in
`evals/codex/verify159-projects.json`. Place each checkout under its
repository basename in the panel directory. With the private traces in
the original layout, the following commands reproduce the native and
trace checks. Offline unit tests use only committed records.

```sh
node scripts/verify155-native.mjs _workspace/verify160 interval
node scripts/verify155-native.mjs _workspace/verify160 blind
node scripts/verify159-traces.mjs _workspace/verify160 interval
node --test scripts/verify160.test.mjs
```

## Frozen results

| Project | Baseline drafts | Candidate drafts | Host acceptance, baseline / candidate |
| --- | --- | --- | --- |
| Manim | 90, 90, 90 | 85, 85, 85 | 3/3 · 3/3 |
| Motion | 90, 85, 85 | 85, 85, 85 | 3/3 · 0/3 |
| Bild | 90, 90, 90 | 90, 90, 90 | 3/3 · 3/3 |
| CPython | 90, 90, 90 | 90, 90, 90 | 0/3 · 0/3 |
| Remotion | 70, 70, 70 | 70, 70, 70 | 3/3 · 3/3 |

For the repeats, all six candidate drafts showed both endpoints explicitly.
The baseline missed the fallback in all three Manim turns and one Motion
turn. In two Motion turns it showed one endpoint with a substitution that
also affected the other. All three fresh projects preserved the same affected
input sets across paired turns. Bild's upper endpoint was affected in every
round but shown explicitly only in round three of each arm. This is a
concrete example of equal scores hiding differences in reported evidence.

Host acceptance declined from 12/15 to 9/15. Motion sessions used integer
edits when the host expected the half-unit float probes. Missing mandatory
edits remained blocking. CPython sessions grouped edits under the two
corrective assertions, while paths mode required four groups. Remotion's
six charges included a broad connective change already detectable by
other negative and out-of-range checks. A structurally accepted report
can still charge twice for the same failure.

## Follow-up experiments

We changed the TypeScript interval default to float and preserved explicit
integer settings. The separate context comparison used that same calculator
in both arms. The lean arm requested batched reads of selected sections
of common, test-guide and witness instead of full files. Token totals count
input including cached input plus output. Uncached totals subtract cached
input. These figures measure usage, not billing.

| TypeScript task | Full | Lean | Full uncached | Lean uncached |
| --- | ---: | ---: | ---: | ---: |
| Motion | 721349 | 583151 | 70812 | 75495 |
| Remotion | 941370 | 744553 | 87439 | 86198 |

Total usage fell 20.1% while uncached usage rose 2.2%. Motion passed
all six host checks at 85. Remotion went from 70/70/75 to 70/70/70.
Its five-finding full-context draft failed paths replay but correctly
avoided a duplicate charge under finite input grouping. All three lean
drafts charged six times. The shorter read plan was left experimental.
For replication the lean arm added this paragraph before Setup item 1.

```text
For a scoped TypeScript numeric function, use these initial line ranges
in one batch with the numbered files. Expand for config, other behavior,
or missing evidence. In list order use 6–97, 98–108, 182–193, 227–306,
315–327 of common, the two source ranges below, all test risks and
1–141, 157–170, 215–245, 294–end of the guide. Include witness.md
1–90 and Final Markdown for T5. Use the documented JSON interface
directly without loading calculator internals unless debugging a failure.
```

The subsequent development build added a compact discovery response
without changing the evidence required for delivery. On the two fixed
TypeScript configurations, `--brief` reduces calculator stdout from
2666 to 680 bytes and 1678 to 1566 bytes respectively. These are byte
counts from an offline check. End-to-end token savings remain unproven.

It also added an opt-in finite Boolean mode. We treated the specified
rows as independent obligations for this experiment. One broad edit
is attached to its first affected row only when every affected row
has independent evidence. Replaying the original CPython drafts
with this setting accepts all six. The new Remotion inventory retains
all ten substitutions and groups them under five affected inputs.
This grouping would be inappropriate for arbitrary samples of a
continuous business rule.

The first six development sessions accidentally used the older host
calculator. It rejected the unfamiliar cases setting on all six.
We preserved these failures as `hostAccepted: false`. Replaying the
exact answers on the matching build (`accepted`) passed 3/3 CPython
and 2/3 Remotion. Remotion still produced six groups once. Its draft
scores were 75/70/75. These are development repeats on known tasks.

One additional turn per project with the matching host at collection
passed both checks at 90 and 75. The same two projects had already
informed the changes. These two successes cannot certify generalization.

## Decision

Across all 50 turns, 34 original host receipts passed, 40 interactive
checks matched the delivered text, and 32 satisfied both. Replaying
with a compatible host accepts 39. All 460 inline examples independently
survived the supplied controls under typed replay. The totals combine
different builds and serve only as collection accounting. Draft spreads
within each three-run cell were at most five points. Missing groups,
duplicate charges and sparse delivery evidence prevent promotion.
The next check needs unused projects with a frozen mapping from contract
obligations to assertions, matching calculator versions checked before
collection, and independent clean suites to measure false positives.
