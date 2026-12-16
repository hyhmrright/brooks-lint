# Typed decisions and delivery checks

## Protocol frozen before inspecting answers

Compare 35ba844 and this revision on three previously unused repositories.
Use the same verify134 request, isolated Codex model gpt-6.1-terra with low
reasoning, three fresh runs per project per arm. Keep all completed drafts
including rejections. The baseline is collected with a separate copy of
35ba844 while developing the candidate. Inspect neither arm before freeze.
No model sees the control file, generated variants or prior answers.

Use verify155-projects and verify155-controls for revisions, file hashes,
scope, domain order and assertions. Differentially check each generated
substitution with Go, Python or Node for the type-erased TS expression.
Never execute model text. Use the original balanced score from the draft
and independently recompute severity arithmetic. Compare the maximum
minus minimum per project across all three drafts, including rejections.
Require at most five points, no increase in false claims and no loss of
validated behavior coverage per project. Measure exact generated edits
separately from semantic coverage. Review other edits manually and retain
unresolved cases. Check behavior coverage for strict lower threshold,
ordinary century exclusion and 400-year inclusion, scalar lower and upper
bounds. Record other valid behaviors separately. Identical scores alone
cannot establish agreement.

Register the host filter before each candidate session. Count receipt
generation for every completed answer separately from acceptance and from
successful interactive joint checks matching the final answer digest.
Target all nine in each measure. A rejected draft cannot be published.
The host has independently supplied configuration, ordinary chat does not.
No scoring changes. No promotion based on this small panel.

## Observations

The candidate freeze is 0a9205d. Each column retains all three sessions,
including blocked reports. Scores agreed with the unchanged balanced scorer.

| Scope | Baseline | Frozen candidate | Targeted repeat |
| --- | --- | --- | --- |
| go-ozzo/ozzo-validation exclusive minimum | 90, 90, 85 | 90, 90, 90 | 85, 85, 85 |
| python-pendulum/pendulum fallback calendar | 85, 85, 85 | 90, 90, 85 | 85, 85, 85 |
| sindresorhus/is scalar interval | 80, 70, 90 | 80, 90, 80 | 80, 80, 80 |

The host invoked the filter on 9/9 frozen drafts. Just one matched the full
generated groups, controls and score. Only that same draft had a matching
interactive receipt. Rejecting a report can mean additional valid edits
or alternate witnesses. Acceptance measures exact evidence agreement.
The host has access to a separate reviewed configuration. The skill alone
cannot enforce that a chat host installs the filter.

The frozen candidate missed equality at another threshold and the
ordinary four-year cycle lost two diagnoses. The third ordinary-cycle
example had an ambiguous anchor (`year % 4` also prefixes `year % 400`).
Both century rules remained visible. The scalar variable endpoints were
missing in round two. In round one, multiplying −1 by 1.25 still excludes
−1.5. That claimed change returned false twice. Exact proposal replay
supports 34/34 baseline tuples and 27/29 frozen tuples. These are counts
of examples, not independent diagnoses. The frozen comparison fails.

## Targeted follow-up

With extended probes, variable arguments move independently from literal
bounds. Strict ordering, ties on either side of zero and Python modulus
changes have explicit probes. The host and interactive joint checks both
passed 9/9. Each project repeated the same groups across three rounds.
The repeat retained the earlier 15 generated survivors and produced 24
survivors among 40 edits. Native checks matched all reported first witnesses
and exclusions. All 72 rendered tuples replayed. The extra proposal CLI
and rejection tests were added after launching this repeat.

The repeat reuses known projects. It does not establish independent recall
or precision. In particular, signed equality probes need not recover every
alternate threshold, and a valid counterexample does not prove the prose
or independence of deductions. This panel did not blind-test strings or
branch ladders. Keep scoring unchanged.

For local reproduction clone the three pinned projects under one parent
and run `node scripts/verify155-native.mjs PARENT` with and without a final
`repeat` argument. The optional live collector `node scripts/verify155-run.mjs
PARENT repeat` requires a fresh output folder and authenticated Codex.
Use the freeze checkout for the original candidate. Raw traces stay local.
`node scripts/verify155-traces.mjs PARENT` checks baseline and candidate
sessions. Append `repeat` to check the follow-up. Offline regression checks
use sanitized answers and receipt digests in evals/codex.
