---
name: brooks-test
description: >
  Test quality review drawing on fourteen classic engineering books — with primary focus
  on xUnit Test Patterns, The Art of Unit Testing, How Google Tests Software, and
  Working Effectively with Legacy Code — that diagnoses structural problems in an
  existing test suite: brittleness, mock abuse, coverage illusions, slow execution,
  poor readability.
  Triggers when: user asks about test quality, shares test files for review, or
  expresses frustration: "tests keep breaking whenever I change anything", "our tests
  take forever", "tests pass but bugs still reach production", or "we have too many mocks".
  Do NOT trigger for: writing new tests from scratch (use the regular test-writing
  workflow) or testing framework/syntax questions — this skill reviews an existing
  suite for structural quality problems, not individual test authoring.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Test Quality Review

## Setup

Batch the following reads with the project configuration and known
target files where possible. Apply configuration first. Reuse prior
reads and fetch only missing evidence.

Use this short workflow for one numeric decision with explicit inputs
or bounded integer axes and scalar controls. Eligible bodies are a
Boolean return, scalar fallback alone, nested min/max or consecutive single-return guards
with a fallback. Verify caller transformations and all scoped assertions.
Batch numbered relevant lines, caller definitions, project config and
these excerpts in one command from the skill directory. Check imports
and shadowing in the same read. Fetch other sources or severity tables
when a finding needs them. Expand for project settings, other behavior or missing evidence.

```sh
sed -n '6,21p;59,72p;98,107p;227,255p;271,291p;302,306p;315,327p' ../_shared/common.md
sed -n '24,32p;204,221p;258,273p' ../_shared/source-coverage.md
sed -n '7,24p;38,45p;46,64p;79,102p;116,140p;162,186p;195,235p;250,$p' ../_shared/test-decay-risks.md
sed -n '7,31p;34,98p;118,135p;305,340p;404,$p' test-guide.md
sed -n '1,35p;42,83p;97,105p;155,173p;285,294p' witness.md
```

For compact English reports apply Process step 5 settings from discovery onward.
Select the probe mode in Process step 3. Cases requires explicitly
independent Boolean inputs (up to 64). For cases, use compact source JSON
for discovery and repeat with markdown for joint replay. For other
eligible decisions use --brief and --joint with the same block.
Keep the full product for independent integer axes. Use named parameter order and
include reaching controls outside the domain. For a scoped fallback,
trace bypasses in prose only. Copy just the requested return as source,
use paths and pass only controls reaching that line. A simple identity
fallback still needs double and square probes. Never substitute --final
or explicit rows for supported source replay.
When a trusted host supplies reviewed full-suite outcomes for one-line
paths, follow "Reviewed suite evidence" in witness.md before locking the
replay. Never infer a suite pass from scoped controls.
For Boolean ranges use paths with --brief. Batch supplemental edits in
history before drafting. Copy one finding per final group, even for
multi-route keys. Distinguish replay groups from independent test gaps.
If one assertion catches every edit across groups, disclose the overlap
and flag the score for review. Keep every tuple and the standard score.
Use --joint without output filters as the last command. For nested limits verify the
unclipped interior as well as both ends. When discovery is empty,
probe a changed interior result before claiming protection.
For chained lower bounds try equality alone on each axis, with a
positive interior coordinate, independently of shrinking the upper limit.
For clipping, batch these independent probes with discovery when possible.
For guarded clipping check each item separately in the same batch.
- Shift each cutoff outward by one interval width and separately
  replace the guard threshold with the opposite bound.
- Extend each guard with equality at the opposite endpoint.
- Reflect the fallback around the midpoint (lower + upper - input),
  double it and square it as three separate edits.

For nested limits double, square and cube the raw input before clipping.
Use only type-safe edits on the declared domain and check every control.
Keep distinct output vectors even when one assertion kills them all.
For paths and interval, verify all additional edits together. Batch any remaining tuples
in one more --brief call with "history":{"extra":[...]} in the header.
This temporary key requests regrouping. Inspect each retention status,
use the returned groups and drop history for --joint. Include every
surviving tuple. One fallback route can cover both an endpoint and an
interior change. Check the obligation before charging it twice.
On unmatched evidence repeat this grouping check before changing modes.
Use one line per field, no blank lines between fields and plain paths.
After a successful joint check send the literal report section unchanged.
Reuse these reads. Skip calculator source unless debugging. For all other
reviews follow the standard setup.

For standard reviews use the guide selection below.

Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md ../_shared/behavior-checks.md` plus the selected guide sections.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

For a standard scan batch the core of `test-guide.md` with applicable rows
below. Expand as soon as new behavior appears. Read the full guide when
uncertain. The core always includes the baseline, postconditions, T6 and scoring. Use
`sed -n '1,123p;163,176p;216,224p;239,257p;305,324p;334,355p;379,385p;404,$p' test-guide.md`.

| Add for | Lines |
| --- | --- |
| Numbers, schedules, signs, ranges, optional limits or indexed selections | 124–162, 225–238, 356–378, 386–403 |
| Accumulation or order | 177–182 |
| Strings, vocabularies, factories, repeated matches | 183–215 |
| Guards, alternative implementations or options | 225–238, 356–378 |
| Requested verification, execution, repeat reviews or reconciliation | 258–304 |
| Fixed inventory comparison | 325–333 |

## Process

**Scope:** if the user did not share test files or point to a test directory, apply Auto
Scope Detection (`../_shared/common.md`) first.

1. Build the test suite map (guide's "Before You Start" section). Within
   the allowed scope, inspect the supplied implementation and contract before
   declaring either missing.
2. Scan for each test decay risk in order (Steps 1–4 of the guide). For T5,
   trace each assertion through its caller. Use the guide's applicable
   probes for regression warnings, guards, state, order, text and ranges.
   Check the original baseline and each isolated change against every
   relevant assertion. Bind any second detector to the same edit. Distinguish
   another exposed input from a separately broken guarantee. Keep outcomes
   per decision before grouping. Remove caught examples before scoring.
3. **Before drafting any T5 finding**, use the Setup excerpts for eligible
   numeric decisions. Otherwise read the opening, Decision AST and
   Final Markdown sections of `witness.md` together. Load other sections
   only for the selected fallback or host filter. When allowed,
   run `node <this-skill>/scripts/check-witness.mjs` with real, nonempty
   JSON on stdin. Use `--block` for source discovery. Start with the
   decision AST in witness.md for returns and guarded decisions
   (including chained comparisons and signed remainder).
   Select one AST mode in this order for discovery and joint replay.
   For a single Boolean return over an explicitly exhaustive ordered
   list of up to 64 distinct, independently required inputs, use
   "probes":"cases" inside ast, even for compound comparisons. Copy
   the full domain in contract order. One assertion can catch many
   edits. Use exactly one T5 per returned group with all its tuples.
   Never infer exhaustiveness from samples. Otherwise use "threshold"
   for one integer comparison with a parameter on the right (one
   finding per surviving outcome), or "paths" for compound predicates,
   nested min/max and consecutive early returns.
   For guarded numeric ranges
   returning the input as fallback use "probes":"interval" instead
   when min/max bindings are available. Check both endpoints and a
   noncentral interior point when legal. Preserve the fallback group.
   TypeScript interval mode defaults to float for number. Use int
   for explicitly integer contracts. For typed AST discovery
   use --brief with the same block to omit excluded edits, then
   --joint with every surviving tuple. Check for other duties beyond
   generated edits. For TypeScript, a numeric branch may return its
   input instead of a constant. For other scalar
   decisions start with "probes":"extended" inside ast.
   Keep every surviving tuple in its returned group, including equivalent
   edits. Never replace this replay with a smaller handpicked subset.
   Declare ast.types in parameter order for fractional inputs
   ("float") and printable ASCII ("string"). Use the full ordered domain,
   including any fractional values. Keep min/max calls and len intact.
   Check the explicit connective with exactly one side true. For short files,
   paste the exact file prefix and `---BODY---` as in witness.md so the
   calculator derives line numbers. Always compare returned anchors with
   independently numbered source before reporting. Use its specialized
   whole-function or compound modes for schedules, clamps, wrapping, caps,
   splitting, paired limits, containment and clipped percentages. Trace
   callers and check every baseline. Distinguish a check that registers a
   callback from one that asserts its result. If a caller is missing,
   look for its definition in scope before deciding whether to score.
   Reconcile previous groups only after
   fresh discovery. Include all tuples for each independent decision in
   one finding. Probe remaining gaps separately. Use explicit rows when
   source mode cannot represent the complete evidence. State the limits
   of the replay in the suite map.
   Apply the Iron Law (Step 5 of the guide). Cross-check proposed assertions
   against each change separately. Keep independent failures in separate
   findings. For paths and interval use the batched history check above once
   for additional proposals. Skip individual `--proposal` calls unless
   debugging. For other modes use `--proposal` with the same typed
   block and controls for each supported extra edit.
   Record unverified proposals separately. A passing example alone cannot
   establish group completeness. Before scoring, rebuild the evidence from surviving examples
   only. Remove refuted examples and superseded edits from the report. If the
   only check for a required behavior demonstrably accepts a broken implementation,
   normally use `Warning`.
   Use `Suggestion` for limited supplemental protection. Reserve `Critical` for
   proven serious impact and exposure.
4. Apply any project severity override and use the Report Template (Step 5 of the guide).
   Include Mode and Scope in the header. Write the severity word in each finding title.
5. If the host supports a final response filter, register the gate in
   witness.md before drafting. Only release its accepted Markdown.
   For compact English source reports use `"compact":{}` in the replay
   configuration unless the host fixes a different configuration. Put a
   nonempty `## Test Suite Map` before Findings and use one
   `Source: Book Title — Principle` per finding. Preserve a host-specified
   `compact.mapOpener` verbatim as the first nonblank map line.
   **Last action before sending an English source replay report** — use
   the full source JSON check above or run
   `node <this-skill>/scripts/check-witness.mjs --joint` using the same
   block, then `---REPORT---` and the entire proposed answer in that
   stdin. Preserve every character, including trailing spaces. Use
   plain relative file names and no trailing spaces throughout the draft.
   Do not reformat links, headings or line breaks on delivery.
   Require the returned score, empty issues and digest. Correct
   and rerun after any edit. Copy the checked Markdown exactly. For
   explicit rows use `--final` with numbered lines. Never count a separate
   score, discovery or format check as joint verification. If blocked,
   disclose the missing check.
   Joint replay includes the scorer. Otherwise use the bundled read-only scorer when available
   and permitted (Step 5 of the guide). Copy its score line unchanged.
   Otherwise calculate from the final active findings using `common.md`.

**Mode line in report:** `Test Quality Review`
