# Verify 185 — retain inputs when a sibling test refutes an edit

Retry uses the original Short inventory and Retry prompt. Compact changes
only the experiment. It asks reviewers to compare consequences under the
existing severity guidance before scoring, including sole checks of required
boundaries and limited supplemental protection. It retains the fixed header
and path screening from Verify 184. Requested Setup excerpts excluding
SKILL.md shrink from 31,730 to 18,430 bytes. Additional reads are permitted
and charged. These changes are tested together, so the results cannot
attribute an effect to any single prompt change.

The [candidate](../scripts/verify185-candidate.mjs) can move a duplicate
history witness to displaced arguments only if replay succeeds. If an
input remains unplaced, try one more eligible history edit and keep the
extension only if it reduces the outstanding count. Recheck the groups
and freeze the complete input before review. Explicitly surface unresolved
inputs for remedy review without granting body credit. No scoring weights,
delivery checks or shipped instructions changed.

## Admission

The [screen](../evals/codex/verify185-screen.json) records 630 entries,
including repeats, from a seed list, dependency names and GitHub Go
repository searches for expression evaluators, rule engines, scripting
languages, JSON queries, spreadsheets and policy engines. Of these, 118
matched earlier archives or local names, 31 clone attempts failed, 341
had no matching comparison and 136 stopped at site review. Eligibility
of those sites remains unknown. boolean_expr passed baseline only.
Fruitfly failed the bounded latency assertion in both copies and the
backpressure assertion in the second. Novelty is relative to local
history. Model training exposure is unknown.

Two repositories advanced with [27 original Go files](../evals/codex/verify185-projects.json)
including seven test files. Both clean copies ran all original packages
for the baseline and each separate overlay, 30 suite runs in total.
Independent QA checked the original assertions and [public clients](../scripts/verify185-clients.mjs)
before the blind sessions. Both copies agreed on failures, active and
masked outputs and call stacks. Reviewers received the original files,
scoped inputs and anchors, without the reference clients or labels.

* **go-parser/parser** uses Expression.Parse and Eval to select an order
  reward when stock plus one reaches the minimum. For stock 1 and minimum
  2, a strict comparison changes 50 to 0. Equal branch values mask the
  change. The native test uses 5 plus 1 against 10, selecting 0 instead
  of 5. Inversion fails parser_test.go:117. Seven surviving edits yield
  six distinct vectors on 16 signed input pairs. Negative stock models
  net inventory and carries no claim about a specific retailer.
* **caibirdme/yql** uses Match on a verified cohort with a minimum
  balance threshold. Zero minimum can incorrectly qualify against one.
  An unverified account masks all differences. Three edits survive with
  distinct outputs on 12 pairs. TestMatch_Int64 checks (10,10) and
  (11,10). TestMin also lowers [4,2,10,8,9] to 2 against 10. It is one
  of four tests rejecting !=. Adding this control before drafting removes
  !=. A third eligible edit preserves (0,0) while the left-zero exemption
  takes (0,1). The new (1,0) checks a positive balance against zero.

Count distinct surviving vectors named in Findings. Also credit any
input that changes an active public output for a survivor, even when the
reported edit itself is refuted. Count such edits separately. Checks on
these finite domains establish gaps in the original assertions, without
establishing a production defect.

## Three paired rounds

All 12 blind deliveries passed strictly. Compact made six joint attempts
against Retry's nine, including three Retry header failures. The candidate
held steady at 80 for Parser and 90 for YQL. Retry scored 84/83/85 and
95/95/95 respectively. The largest paired difference was five. All
candidate T5 groups were Warnings. This verifies consistency on these
boundaries only. No limited-exposure control proves Suggestion calibration.

Body recall rose from 12/27 to 21/27. Parser gained one vector per round
on (0,1), from 3/6 to 4/6. YQL rose from 1/3 to 3/3. The right-zero
exemption was already detectable at (0,0). The new input (1,0) exposed
the right-zero veto, changing true to false. Across rounds this gives
six gains on existing inputs and three on one distinct new detector.
No effective input was lost. Scoped refuted edits fell from three to zero.

The six repeat deliveries passed strictly with one joint check each.
Spec and InfluxQL held 3/5 and 4/5 respectively, retaining 21/30 against
archived Retry's 15/30. Spec restored (0,-1) without adding a new vector.
Both projects scored 85 throughout. Against archived Retry the gaps are
zero and five. Against Paths 184 the last InfluxQL score moved from 93
to 85, an eight-point historical difference as the two zero boundaries
moved from Suggestion to Warning.

## Usage

Each cell gives Compact minus frozen Retry, uncached then total, including
all retries. Repeat controls are historical. All 18 traces included the
requested numbered slices and brief check in the first command. Parser
needed two additional reads across rounds for argument handling and
guide sections. Spec needed three more project reads. This does not
establish that every caller definition was available on the first read.

| Project | Round 1 | Round 2 | Round 3 |
| --- | ---: | ---: | ---: |
| Parser | +1618 / −49519 | −972 / −41609 | +2242 / −70595 |
| YQL | +5918 / −29001 | +4932 / −35949 | +471 / +910 |
| Spec repeat | −469 / −23041 | +3713 / −67468 | +120 / +40127 |
| InfluxQL repeat | +2240 / −77125 | +4301 / −20235 | +4452 / −22177 |

Blind total fell from 670,452 to 444,689. Uncached rose from 82,789
to 96,998. Cached input fell from 587,663 to 347,691, while uncached
input grew by 14,632 and output fell by 423. Repeat total fell from
557,030 to 387,111 and uncached rose from 73,688 to 88,045. Only one
pair in each cohort improved on both metrics. The cost gate fails.
Keep the workflow experimental. Only the independent offline input
planner, tests and usage guidance are suitable for main.

## Independent review and reproduction

An independent reviewer examined all 18 shuffled answers without the
mapping and replayed every literal against the confirmation copy. No
explicit whole-suite false claim was found in either arm. All three
refuted edits were scoped YQL Retry claims. Parser Retry round two also
suggested port contention as T2. The listener exists but no assertion
depends on binding the port, so this is unsubstantiated. Round one
described four edits as controls despite a single original input.
Keep the original scores and exclude these observations from verified
business gains. The five historical checks remain 62/62, 58/58, 111/111,
48/48 and 39/39. The final check includes host evidence with 20/39 in
Exact bodies.

Run `node --test scripts/verify185.test.mjs` and
`node scripts/verify185-results.mjs` offline. To validate the raw archive,
pass the Verify 185 and Verify 184 first directories in that order, each
with its confirm sibling. For a fresh collection, use two clean copies
of both pinned repositories with dependencies cached. The following
commands execute upstream code for each root.

```sh
node scripts/verify174-suite.mjs ROOT 0 compact
node scripts/verify174-suite.mjs ROOT 1 compact
node scripts/verify185-clients.mjs ROOT
node scripts/verify185-sibling.mjs ROOT
```

Inspect all assertions and both client matrices before replacing any
reference hashes. Logs contain durations and stack addresses. Freeze
with `node scripts/verify173-run.mjs FIRST freeze compact` and
`node scripts/verify173-run.mjs PREVIOUS_FIRST freeze repeat185`.
Only use live in place of freeze for authorized sessions on fresh roots.
