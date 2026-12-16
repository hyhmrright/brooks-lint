# Finite-domain review and context comparison

The baseline is a70d52a. Each arm used three isolated Codex turns per project
with gpt-6.3-astra at low reasoning effort. The evaluator provided the same
bounded contract, file excerpts, and request from verify134-design.mjs,
with no answers, mutations, expected finding counts or prior turns. Projects
are new to this panel series. Repeats measure variation on the same evidence.
The two clipping tasks are closely related. These are local contract checks
and cannot establish repository-wide gaps or population error rates.

[Project pins](../evals/codex/verify159-projects.json) include full-file hashes,
one-based included ranges, assertion controls and ordered domains. Blank
excluded lines preserve source positions. mathgl uses all three IsClamped
checks. Manim uses the integer docstring example. Motion uses the midpoint
check alone, deliberately excluding the upstream outside cases.

## Frozen comparison

Baseline and candidate share all calculators and scoring rules. The only
difference is the Setup text below. Read requests are advisory. Usage counts
input including cached input plus output on completed turns. No estimates
of billing or of the cost of interrupted attempts are included.

```diff
--- a/skills/brooks-test/SKILL.md
+++ b/skills/brooks-test/SKILL.md
@@ -24,13 +24,20 @@
 target files where possible. Apply configuration first. Reuse prior
 reads and fetch only missing evidence.

-1. `../_shared/common.md` — Iron Law, Project Config, Report Template, Health Score
+1. For explicit read-only scope without project config, read
+   `../_shared/common.md` lines 1–97, 182–193, 227–258 and 271–327
+   together. Otherwise include the applicable config and scope sections.
+   Load history and triage when needed.
 2. `../_shared/source-coverage.md` — batch Review Discipline and test sources
    (lines 24–32 and 183–273) with setup. Fetch other books for relevant
    citations or tradeoffs only.
 3. `../_shared/test-decay-risks.md` — test-space symptom definitions and sources
 4. `test-guide.md` (this directory) — the test quality review framework

+When using scalar AST replay, batch `witness.md` lines 1–146 with the
+guide. Read other replay sections only if their mode applies. Use one
+numbered source read. Avoid repeated tool output by reusing that evidence.
+
 ## Process

 **Scope:** if the user did not share test files or point to a test directory, apply Auto
```

## Separate protection control

Both control arms use their respective contexts with the new explicit clean path in
witness.md and check-witness.mjs. The panel adds synthetic assertions for every
remaining domain input via verify159-panel.mjs. These assertions are
supplemental examples, not upstream tests. The same three functions run
with each contract fully protected. This comparison measures spurious deductions
separately and is excluded from the token comparison. The calculator checks
the supplied controls. The reviewer must still establish their correspondence
to the tests and evaluate risks beyond T5.

## Reproduction

With the three pinned clones in a directory under their repository basenames,
run `node scripts/verify155-native.mjs <directory> finite`. Go, isolated
Python and Node execute only the pinned fragments and deterministic edits.
The three fragments generate 9, 14 and 18 edits. Respectively 3, 6 and 4
survive the partial checks. The native comparison verifies outputs and group
assignments for these edits. Additional proposals use typed finite replay.

`node scripts/verify159-traces.mjs <private-directory>` reconstructs the
archive from private CLI traces. Never execute commands from a trace.
The offline tests replay the archived answers without CLI access.

## Results and decision

| Project | Baseline scores | Candidate scores | Baseline tokens | Candidate tokens | Change |
| --- | --- | --- | ---: | ---: | ---: |
| mathgl | 90, 90, 90 | 90, 90, 90 | 531,902 | 441,460 | −17.0% |
| Manim | 90, 85, 85 | 90, 90, 90 | 755,576 | 455,644 | −39.7% |
| Motion | 90, 89, 85 | 90, 84, 85 | 651,912 | 777,838 | +19.3% |

Total usage fell from 1,939,390 to 1,674,942 (13.6%). Excluding cached
input, Python went from 78,819 to 68,276 and TypeScript from 72,299 to
78,374. Output length, additional discovery and tool calls vary with each
turn. Motion command output grew from 248,206 to 291,020 characters.
Three pairs per project cannot isolate a reliable cost effect.

Both arms covered 18/18 generated duties, two per project per round. That
measure misses an additional replayable behavior found during open discovery.
A change to the fallback can preserve the midpoint while moving an endpoint.
Manim baseline found this in 2/3 turns and candidate in 0/3. Motion baseline
found it in 1/3 and candidate in 2/3. These are exploratory observations
outside the frozen denominator. Replaying a prior endpoint example blocks
an incomplete draft and the added direct assertions catch the example.
The history regression is separate from independent discovery.

Motion candidate spread reached six points. A five-point endpoint warning
and one-point name suggestion account for the difference between 90 and 84.
Each arm suggested renaming the test once. The generic name is observable,
but its maintenance impact is uncertain. Both protected arms had zero T5
deductions in nine turns each. The baseline scored 100 throughout. In the
later compact replication, one Go report scored 99 for T1. The synthetic
TestExtra name excludes it from a focused IsClamped run. This is a real
selection difference in the fixture. It does not establish an upstream
defect. Count it as an additional deduction when assessing overall parity.
The other eight compact controls scored 100.

All 36 drafts passed host replay, including two reconstructed from terminal
events. Exact in-session verification was observable for 9/9 baseline,
8/9 candidate, 8/9 baseline controls and 9/9 compact controls. Both missing matches were Motion. Successful
skill reads were detected in 35 turns. One Manim baseline command printed
the skill before a grep miss returned a nonzero exit code. Two first-round
Go turns reconnected before a complete final answer and terminal usage.
The original collector aborted those batches. Four missing sibling traces
were recollected. The archive retains all completed traces available.

Keep the existing Setup and score weights. Further work should test fallback
preservation on fresh non-midpoint cases and measure shorter TypeScript reads
separately. The finite clean path changes delivery eligibility only.
