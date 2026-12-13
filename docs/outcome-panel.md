# Python outcome challenges

## Frozen design

Before discovery or execution we recorded the SHA-256 of the source plans
(`c856bbbbdf11` prefix) and cases (`c40d4439565d` prefix). Full pins appear
in both runners. Each plan includes a commit, exact source and test digests
and two edits per candidate. Ten candidates cover three Python functions.
The planner recognizes selected branch conditions, lowercasing, replacement
and codec policies. These are hypotheses about the observable outcome.
For example, a user-defined replace method may have different semantics.

The deterministic selector gets only ordered lists of input indices that
distinguish public changes. For each change still undetected it picks the
first such index. A second arm uses a transcribed subset of upstream
assertions, in the first rows of each domain. The Python adapter extracts
the named code and required helpers, checks each expected string or error
class and executes one change at a time. The 43 inputs cover 27 package
names and validation settings, nine filename conversions and seven durations.
The adapter does not run upstream test suites. Both executions agreed byte
for byte on Python 3.15.3 with POSIX paths and a UTF-8 filesystem encoding.

| Entry | Public fit | Fitted pairs | Selected pairs | Fitted novel signatures |
| --- | ---: | ---: | ---: | ---: |
| Packaging canonicalize_name | 4/4 | 1/4 | 3/4 | 1/4 |
| Click format_filename | 4/4 | 4/4 | 1/4 | 1/1 |
| Django duration_iso_string | 2/2 | 1/2 | 1/2 | 1/2 |

A pair counts once only when both changes are detected. A novel signature
is a distinct set of differing input indices absent from all public changes
in that entry. This prevents counting Click's three codec challenges as
new evidence. The public selector already picked invalid input examples.
Its score stays perfect for Click. Repeating selected assertions twenty
times leaves all results unchanged. Using every input catches every pair.

The Packaging validation change rejects even valid names with validation
enabled. Click's codec changes raise or discard invalid input. Django can
emit a minus for zero. The selected assertions missed those changes.
The Django equality case is a known regression control from the earlier
panel. Hidden means excluded from the selector and review prompts.
The cases were curated with source knowledge and the edits are now public.
A future adversarial evaluation needs a fresh private plan and an independent
party holding the commitment. A digest cannot establish that isolation.

## Blind discovery and tied scores

Nine isolated gpt-6.1-terra sessions at low reasoning reviewed T1–T6.
Each received source and tests, the named scope and candidate IDs with lines
and promises. No edit lists, prior answers or execution results were included.
All nine traces matched. All reported scores agreed with the balanced scorer.

| Scope | Scores | Spread | Findings outside the ID map |
| --- | --- | ---: | --- |
| Packaging | 80, 70, 65 | 15 | 1, 1, 1 |
| Click | 70, 75, 65 | 10 | 2, 1, 3 |
| Django | 80, 80, 80 | 0 | 0, 1, 1 |

The earlier [Django panel](source-panel.md) scored 65, 70 and 80.
This repeat changed both the inventory and the prompt. Three rounds cannot
isolate the cause or establish stability across projects. The new scopes
still vary substantially. The selected packaging tests cover default
normalization and validation failures. Other supplied tests are context.

Each Django report contained four warnings. All three reports gave the exact
zero input and before/after strings for the measured equality escape.
The literal matcher checks this one example only. The first report mapped
negative fractional magnitude loss to the sign guard. The others left it
unmapped. Round two changed the argument to a helper and round three changed
the negation. The same count can conceal different proposed faults.

The comparison keeps repeated IDs, risk codes and severities. A tie with
changed mappings, changed title or symptom text, or unmapped findings enters
review. Text differences can be paraphrases. A match cannot prove agreement
either. No diagnostic deduction is added or removed automatically.

## Replay

Run `node scripts/outcome-panel.mjs` offline. Append `--verify DIR` for
retained traces or `--discover PARENT MODEL` for new opt-in Codex sessions.
For opt-in execution in a disposable environment with trusted tools use
`python3 -I scripts/run-outcomes.py PARENT`. PARENT contains packaging,
click and django repositories with the pinned commits available to git show.
Compare stdout with evals/codex/outcome-evidence.json.

See [Rotating outcomes and repeated open diagnoses](rotation-panel.md) for the next controlled comparison.
