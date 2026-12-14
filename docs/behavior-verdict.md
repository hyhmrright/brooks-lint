# Evidence and score stability

This experiment separates discovery from severity decisions. It leaves the
shipped guide and balanced Health Score unchanged. The earlier
[AST study](ast-consensus.md) supplies a retrospective check.

## Design

Commit `6b80a36` fixed the new projects, snapshots, prompts, AST maps,
input domains, 20 edits and behavior grades before collection. Three isolated
Codex sessions per project per arm used gpt-6.1-terra with low reasoning.
Both arms saw source and scoped tests. The assisted arm also saw AST sites
and instructions to challenge its proposed changes and grade by contract.
Neither saw mutants, grades or outputs. This comparison cannot isolate the
effect of any one prompt change.

For bytefmt, crossing the wrong binary unit boundary violates the documented
unit selection rule. Exact decimal rounding is characterization. For pydash,
the stated inclusive bounds and optional upper limit govern numeric results.
For colord, correcting noisy half values is documented. The precise effect of
an epsilon near a hundredth is a narrower characterization. The first class
receives Warning and the second Suggestion. These are manually specified
experimental decisions. A passing assertion alone cannot assign severity.

Run only pinned source with trusted local tools. Extract 15 Go equality
checks from the ByteSize context, replay 12 Python parameter cases against
the isolated clamp definition and run six TypeScript roundHue assertions
with Object.is. These adapters do not exercise the complete upstream suites.
All baselines passed. Three controls failed their scoped checks. The other
17 edits passed and changed at least one frozen output.

Require the proposed expected value to match the original and distinguish
a survivor at the cited line. If several survivors change, accept only a
single behavior family and record each distinguished member. Never execute
report text. Count each measured behavior once per round, regardless of
finding splits or repeated examples. Retain the original deduction for an
unresolved, partially matched, critical or non-T5 finding. Preserve observed
grades and member IDs for review. Compare exact symptoms for unresolved
findings, so paraphrases can overstate disagreement.

The strict gate requires complete three-round member coverage, retention of
prior union and stable hits, matching behavior identities, correct arithmetic,
no unresolved findings or wrong expected values and adjusted spread at most
five. The separate pair comparison withholds each round in turn and measures
the groups found by the remaining two. It excludes unresolved claims and
cannot substitute for the full report.

## Results

Counts below are distinct surviving edits. Scores use recomputed deductions.
The autonomous colord report in round two printed 85 instead of 84.

| Project | Union autonomous → assisted | All three rounds | Assisted raw | Assisted adjusted | After exploratory replay |
| --- | --- | --- | --- | --- | --- |
| cloudfoundry/bytefmt | 5 → 11 of 11 | 5 → 6 | 69, 69, 74 | 89, 89, 94 | 89, 89, 94 |
| dgilland/pydash | 1 → 3 of 3 | 0 → 1 | 60, 75, 45 | 60, 75, 45 | 65, 75, 50 |
| omgovich/colord | 2 → 2 of 3 | 2 → 1 | 85, 80, 75 | 89, 80, 79 | 89, 85, 84 |

No project passed. All eight autonomous hits remained in the assisted union.
The precision isolation edit in colord disappeared from assisted round two.
The smaller half correction survived all discovery. Unit selection just
below each Go boundary appeared only in assisted round three. All assisted
two-round combinations nevertheless gave identical measured scores within
each project (94, 85 and 94 respectively). These overlapping pairs can hide
missed members. They are not independent replications.

Of 105 proposed assertions, 57 distinguished a frozen survivor. A separate
set of 12 edits chosen after seeing reports supported another 40. Eight
remain unresolved. No parsed expected value contradicted the original.
Agreement measures assertion utility on these inputs. It cannot establish
the exact proposed edit, contract correctness, overall recall or an unchanged
false-positive rate. In particular the three autonomous colord rounds scored
84 after adjustment with different unresolved symptoms. Extra execution
resolved those differences. The assisted diagnoses still differed.

Historical replay preserves all original measured hits. Treat duration
thresholds as characterization, combine the later duration bands and group
the two base operations in countTrailingZeros. Treat numeric requirements
as warnings. With the historical follow-up edits, assisted spreads were 4,
5 and 10. The two factorial rounds scoring 70 distinguished rejecting modulus
one at validation versus skipping its reduction in the loop. Keep these
separate. Prior reference conflicts and the duration split remain open.

## Reproduction

Run `node scripts/verdict-panel.mjs` for offline replay or append
`--history` for the retrospective comparison. The project manifest under
`evals/codex/verdict105-projects.json` gives Git revisions and file hashes.
Place each clone under its repository basename in a common directory.
Set BROOKS_TEST_TYPESCRIPT to the absolute trusted typescript.js path and
BROOKS_PYTHON to Python 3.13. Use Go on PATH.

```sh
node scripts/verdict-panel.mjs --execute "$clones" > observations.json
cmp observations.json evals/codex/verdict105-observations.json
node scripts/verdict-panel.mjs --verify "$private_traces"
```

Trace verification requires the original private blind and assisted directories.
For a separately authorized live run, invoke `--discover "$clones" "$model" blind`
and repeat with assisted. Put the printed directories under a common parent
as blind and assisted, retaining reports.json and event files. Run
`--compare "$clones" "$parent"` to verify those traces and execute both sets
of edits without replacing the frozen observations.
