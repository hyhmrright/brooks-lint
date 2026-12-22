# One JavaScript cutoff

Use for a complete local suite, one plain const arrow comparing its integer
argument to an interior literal (< <= > >=), a bounded safe integer contract
and direct Boolean observations only. Expand to numeric.md for other duties,
history, host gates, configuration, uncertain bindings or unsupported syntax.

Read ../_shared/reading-plan.md. Map files, levels, counts, runtime and limits.
Scan all six risks. Verify implementation against the independent contract
first. Report a production defect (unscored), wrong oracle or unknown
separately. Require a passing baseline. Trace every assertion through callers.
Flatten arrays only when every element is asserted exactly.

Run node scripts/check-witness.mjs here with literal JSON stdin. Copy the
exact declaration, line, inclusive range and all observed controls, e.g.

    {"cutoff":"export const due = x => x < 3;","first":2,"range":[0,6],"controls":[[[2],true],[[3],false]]}

Inspect groups for both shifts and the equality toggle. Check endpoint edits
separately. A surviving endpoint edit requires an independent plausible duty
before scoring. For such findings use explicit rows per witness.md including
all surviving duties. Otherwise disclose untested endpoints. Never infer
complete protection. Expand for other plausible edits or missing evidence.

Use the standard header including **Health Score:** N/100, ## Test Suite Map,
## Findings and ## Summary. Group each surviving cutoff input once as T5.
Put every tuple in group order in Symptom, each in single backticks as exact
compact JSON. Use one line per Iron Law field. If clean write only
`No findings.`, `未发现问题。` or `未發現問題。` under Findings.
State the cutoff-only scope. Always run the same command with --final,
same JSON on line one then complete Markdown, even if clean. Require empty
issues, score and digest. Deliver unchanged or disclose blocked verification.
