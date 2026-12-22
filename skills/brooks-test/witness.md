# Replay T5 examples before publication

Use only the trusted installed skill copy. From this skill directory, pipe
one JSON object to `node scripts/check-witness.mjs` on stdin (64 KiB limit).
Use a quoted heredoc or a tool with literal stdin. Never interpolate source
into shell commands. No project code runs. This checks supplied calculations.
Independently verify the edit, legal inputs, expression translation, coverage
of every scoped assertion and independence of behaviors against source.

## Decision AST and joint check

For a completed review with no findings, put only `No findings.`, `未发现问题。` or `未發現問題。` between
`## Findings` and `## Summary`. Joint replay accepts this only for a finite
AST domain with direct numeric or Boolean assertions for every input and
no unresolved evidence. Check all six risks independently. Missing edits
alone cannot establish protection. Report any blocked check.

For scalar arguments in Go, Python and TypeScript use a contiguous
literal body ending with a return. Omit the signature. Copy either one
return line or every consecutive single-return guard and its fallback.
Use parameter names in declaration order. For short files omit `first`.
Paste all lines from the start of the file through the line immediately
before the fragment, preserving blank lines. Insert `---BODY---` on its
own line just before the first copied statement. The prefix is counted
only. Compare every returned line and edit with numbered original source.
For large files use the first **copied** one-based line number as `first`
instead. An incorrect offset can otherwise pass every arithmetic check. Verify omitted code cannot change the inputs or bypass the copied
body on any probe or control. Include all controls even outside the search
domain. Never omit an assertion to fit this mode.

For compact AST discovery, `--brief` accepts the same input as
`--block` without a draft. It keeps every surviving tuple, baseline,
issue, lost group and retention record. It summarizes exclusions by
status and omits the decision list. Rerun `--block` for individual
exclusions or disputed groups. Only joint replay checks delivery.

Run twice with a quoted heredoc. First use `--block` through the last
source line only. Then use `--joint` with the identical input plus the
separator and actual complete draft. For example, discovery on
a two-parameter Python predicate uses

```sh
node scripts/check-witness.mjs --block <<'END'
{"ast":{"language":"python","params":["x","y"],"probes":"extended"},"first":9,"product":[[[]],{"range":[-2,4]},{"range":[1,4]}],"controls":[[[0,2],true]]}
    return 0 <= x < y
END
```

Use lowercase `go`, `python` or `typescript`. For one parameter use
`"range":[lo,hi]`. For independent axes start product with `[[]]` as
above. Use explicit `domain` for correlated inputs. Controls are
`[[arguments],expected]` pairs. The grammar supports safe integers,
parentheses, unary minus, +, -, *, Go and TS signed remainder, comparisons,
Python comparison chains and short-circuit Boolean conjunction/disjunction.
Require nonzero divisors and 64-bit Go int. Python % requires a positive
integer literal divisor. No assignments. Copy complete if / elif / else
or if / else if / else ladders with one return per arm. Use a single
line for each closing brace followed by else and its opening brace.

Optional `"types":["string","float","int"]` inside `ast` declares each
parameter in order. Default is all int except TypeScript interval mode (float for number). Use printable ASCII and unescaped
double-quoted literals, finite binary64 inputs with magnitude at most
2^53−1 and decimal literals without exponents. Avoid signed zero,
float32, overflow, fused operations, implicit conversions and Go constant
arithmetic with differing precision. Use explicit domain rows in contract
order for fractional values. Supported calls are unshadowed two-argument
numeric min/max (Go 1.21+, Python, TS Math.min/Math.max), string len
(Go/Python) and TS string parameter .length. Confirm the bindings and
types first. For example use `"ast":{"language":"python","params":["s"],"types":["string"]}`
with `return len(s) > 2` and `"domain":[[""],["ab"],["abc"]]`.
For exhaustive finite Boolean obligations use cases below first.
Otherwise use `"probes":"paths"` for compound Boolean returns, nested min/max
and consecutive early returns. It includes extended probes and accepts
single-line TypeScript `if (x < 0) return -1;` guards. Replay over the
whole declared domain. Each group names the set of affected original
routes (T/F branches and L/R selected min/max operands, ties left).
Boolean results include acceptance or rejection and the edited route.
One Symptom contains all surviving edits with the same set, including
additional verified inline proposals. When each affected route already
has a separate witness, attach a multi-route edit once to the first
sorted route. Explain all its effects without charging it again. Check overlapping sets for distinct
contract duties. If routes and obligations disagree, stop for manual
review and disclose the mismatch. Keep the domain and controls fixed.
In TypeScript paths mode integer and fractional returns both have type
number. A generated integer literal plus or minus one in a return can
also be reported as its exact integer result. Keep the rest of the line
unchanged. Never substitute a different edit based on equal sample outputs.

Only when the contract defines each input as an independent Boolean
obligation, use `"probes":"cases"` for a single predicate with an explicit,
fixed ordered domain of up to 64 distinct rows. Group edits by all changed
zero-based row indices. If each changed row has its own isolated witness,
attach the broad edit once to the first affected row and explain every
effect. Preserve the domain order for history. Never infer independent
duties from samples of a larger contract.

For numeric guards followed by a direct parameter return, use
`"probes":"interval"` with unshadowed min/max (Go 1.21+, Python,
TypeScript Math). This extends paths with a tighter lower or upper
bound on the fallback alone. Verify both the unchanged interior and
changed endpoint. Keep distinct surviving edits together on that route.
No extra domain inputs are implied. Probe other legal values separately.

Use braces on the guard line and closing braces on separate lines for
Go and TS. Keep Python indentation. Unmodeled syntax needs explicit rows.

For one Boolean return comparing an integer expression against an
integer parameter on the right with <, <=, > or >=, use
`"probes":"threshold"` inside ast when the contract has one cutoff.
Include lengths measured in the contract's units. Use the complete
finite domain. Replay probes the tie, neighboring cutoff and a fixed
limit. Group by required original outcome across all changed inputs.
One T5 protects required acceptance and one protects required rejection
when both survive. A constant limit and a shifted limit breaking rejection
belong in the same Symptom. Include each surviving tuple exactly once.
Additional supported substitutions may appear alongside these in the
same inline format. Joint replay reparses them, checks the controls and
both outputs and rejects changes affecting both directions. Resolve mixed
or independent duties separately before scoring. Do not use this mode
for multiple decisions. Keep the same probes setting through delivery.

Use `"probes":"extended"` inside `ast` to also perturb variable min/max
arguments, double positive Python modulus constants, and check the
opposite ordering and signed ties for strict comparisons. Inspect every
surviving tuple, including multiple edits of the same behavior. Use the
same setting through delivery. If another edit is needed, calculate both
outputs at the exact proposed input first. For a scaled boundary, write
down the scaled value before comparing. Reject a tuple with equal outputs.
Do not replace a checked edit with a similar unverified example.
For an additional scalar proposal, pass a JSON config containing source,
first, ast, domain (or range/product), controls, optional caller and a
single `tuple` to `node scripts/check-witness.mjs --proposal`. Require
`survives`. Use unique anchors, including delimiters when a token may
prefix another. This reparses the changed fragment and checks its exact
input and all controls. It does not check grouping or the final draft.

Check the guard on both parities, each variable bound against peer
bounds, and both outcomes for each sign of each remainder operand. For explicit
Boolean connectors, distinguish accepting one condition from requiring
both. Check whether a single edit changes results on multiple axes while
each individual predicate remains intact.
Treat these as probes. Require distinct contract failures to split a
finding. Check that proof inputs for each finding isolate its decision.

Read `decisions` even for caught or unchanged edits. Each comparison
and integer result has a position within this fragment. Confirm each
key against the contract before charging. Inspect untested interactions
and other substitutions independently. For the same scope and fragment,
after fresh discovery supply earlier `groups` as `history`. Combine prior
rounds by union of exact tuples per key. The calculator reruns each old
edit and input against current controls, even when that key still exists.
Inspect caught edits and resolve any stale, moved or missing evidence.
Never transfer a charge just because an identifier matches.

For all source modes the final stdin ends like this (replace the last
line with literal Markdown, without fences).

```text
---REPORT---
<full report including Mode, Scope, Health Score, Findings and Summary>
```

Prefer the returned tuples in order within each T5 Symptom. For typed AST
blocks, joint replay also accepts a unique shorter anchor that produces
the identical edited line, a different distinguishing input from the
declared domain, or reordered tuples. Include every surviving edit once
in its original group. The checker verifies both outputs and all controls
before matching. Keep exact tuples and order for other replay modes.
A clean joint result prints a SHA-256 digest of the trimmed draft.
If the host only permits JSON, pass the same source configuration plus
`markdown` on stdin without flags. This complete source replay also
returns a digest. Discovery and format checks cannot attest a draft.
Do not append that receipt to the answer. Recheck even small prose edits.

## Compound decisions

For the method and function shapes below use
`node scripts/check-witness.mjs --block` with a quoted heredoc.
The first line is compact JSON. Paste the original source literally
starting on line two. No surrounding quotes, line numbers or fences.
Do not put a blank line before the first declaration.

- For a Python three-argument clamp with mirrored ordered and reversed
  branches, include the complete typed function. Cover both orderings,
  equal endpoints and both interior returns. For three independent
  integer axes use e.g. `"product":[[[]],{"range":[0,4]},{"range":[0,4]},{"range":[0,4]}]`.
  Each bound groups its comparison and selected endpoint within that
  ordering. Preserve the separate order decision.
- For a TypeScript arrow function converting an integer string or
  percentage then clipping to a positive maximum, copy the declaration
  through its closing brace and semicolon. Verify the external regex
  matches every supplied string with numeric capture 1 and optional
  percent capture 2. For example use `"product":[[[]],["0","50%"],[1,100]]`.
  Use only canonical signed integers up to seven digits with optional
  percent suffix, excluding negative zero. Maxima must be positive
  integers up to one million. The calculator uses JS division followed
  by multiplication. Trace the caller separately. Only use direct
  helper controls if the asserted result observes each component exactly.
- For containment copy the entire method from its public declaration.
  Arguments are receiver x, y, width, height, then point x and y.
  Use a product of receiver tuples and two independent axes. For example
  `{"first":30,"product":[[[2,3,4,5],[1,1,0,3]],{"range":[0,9]},{"range":[0,9]}],"controls":[[[2,3,4,5,2,3],true]]}`.
- For the Python pair copy **all three consecutive methods**, starting
  at `def with_maximum`, including `with_minimum` and ending with the
  optional dispatch return. Preserve indentation, docstrings and blank
  lines. Confirm a nonnegative ordered receiver with fields minimum and
  maximum. Arguments are those two values then lower and upper limits.
  Use JSON null for omission. For example
  `{"first":10,"product":[[[1,4],[0,2]],[null,0,3,8],[null,0,3,8]],"controls":[[[1,4,3,null],["literal",[3,4]]]]}`.
- Replace example data with every legal receiver, axis and control in
  scope. Product syntax is a list of argument prefixes followed by one
  list or inclusive range per axis. Use explicit domain for correlated
  arguments. Unsupported syntax requires explicit rows.
- Read baseline, groups and exclusions. Group different substitutions
  on the same edge together. Keep distinct edge decisions separate.
  Keep each independently affected component, zero default, preservation
  of a nonrestricting limit and crossing order distinct when supported.
  Retain additional independent evidence outside the generated set via
  explicit rows. Do not discard it to pass a check.

**Before answering**, use `--joint` and repeat that input with a new line containing only
`---REPORT---` and the actual Markdown report below it. This checks the
same evidence and score as final mode. A run without a returned score
does not verify the report. Correct every mismatch before copying.

## Whole-function replay

Try this first for Python typed integer clamps with a nested conditional
return, TypeScript numeric functions taking a signed remainder then
wrapping above and below half a period, a Go unsigned cap with widened comparison, a Go
nonnegative integer schedule with zero guard and ordered switch, or a
TypeScript slash split that removes one leading empty component. Supply
the **complete** function copied from source, its one-based first line,
legal argument lists in contract order and every control (syntax below).
Use 64-bit Go int. Include both endpoints. For a Cartesian domain expand
all pairs. For a single inclusive integer domain replace `domain` with
`"range":[lowest,highest]` (up to 8192 integers). Supply literal source
including docstrings, comments and blank lines. Example input for the same calculator:

```json
{"first":11,"source":"func capSize(a uint32, b int) uint32 {\n if int64(b) > int64(a) {\n return a\n }\n return uint32(b)\n}","domain":[[4,3],[4,4],[4,5],[65536,65536],[65536,65537]],"controls":[[[4,0],0],[[4,9],4]]}
```

For indirect tests include the outer calculation. Put one common
`caller` at the top level with two-element controls, or give each control
its own third element. For example, a length plus a bit-length prefix plus
the helper result uses
`"caller":["+",["+", "$0",["div",["+",["bits","$0"],7],7]],"$out"]`.
Keep the actual asserted total in each control. If the expected side calls
the same helper, retain that dependency in the expected expression.
Read back `baseline` for each control and use its actual and expected
values in the report. At zero a prefix of (0 + 7) / 7 contributes one.
A mismatch requires retracing the control against source. Never replace a
caller assertion with a direct helper assertion to make replay succeed.

The calculator recognizes limited syntax, builds original and edited
expressions and returns one distinguishing tuple per surviving edit in
`groups`. Check the anchor against numbered source and interpret the
keys as proposed behaviors. With an inclusive range, `equivalents` records
a singleton whose entire changed output vector matches exactly one edit
in a larger group. When the same corrective assertion covers both, keep
both tuples in that group and charge once. Check independent contractual
requirements separately using explicit rows. Do not infer equivalence
outside the supplied range. Preserve both directions of a boundary in
one finding when they test one contract decision. Independently check
for other gaps. Use `previous` with keys from the same scope to detect
losses. Inspect `excluded` separately. An unchanged result holds only on
the supplied domain. If syntax, grouping or additional edits require it,
switch to explicit rows for the complete inventory.

## Final Markdown check

For literal source blocks finish with `--joint` above. For explicit rows
in localized reports with inline JSON pipe a quoted heredoc to
`node scripts/check-witness.mjs --final`.
Use a literal quoted heredoc, keeping the report outside the JSON so
backticks and quotation marks need no escaping. On line one put the
same compact anchored rows JSON without
score or report. Starting on line two paste the complete proposed Markdown
literally, including Mode and Scope. With unsupported edits use only
`{"preset":"balanced"}` (or the configured preset) on line one for format
checks. Require a clean result, then copy the checked text without changing
any spans. Never use a placeholder for a missing edit.

Alternatively add `markdown` containing the entire proposed
report to the same input (source mode or rows with lines). Omit `report`
and `score`. Include one **Health Score:** NN/100 line, ## Findings,
severity headings, bold T-code titles ending in (Warning) or the appropriate
severity, each of the four fields on its own single line, then ## Summary.
In each T5 Symptom put all replayed tuples of one group in order, each in
its own inline code span. Reserve bracketed code there for tuples.
Fix errors and replay before copying the checked text. This compares
structured evidence, severity and total. It cannot detect a false statement
in prose, verify manual judgments or establish coverage of unseen tests.
When some edits cannot be replayed, run
`node scripts/check-witness.mjs --format` with only `markdown` and `preset`
in the JSON object. This checks structure, repeated or invalid tuples and
arithmetic only. It returns `replayed:false`. Keep the actual control checks
separate. For other formats use the inventory check below. Disclose the
limits of manual inspection. After any correction replace the failed span
and check the exact final text again. Never append a correction or placeholder.

## Explicit rows

For example, a fee should be twice the quantity. The only test checks zero.

```json
{
  "rows": [{
    "id":"fee.multiplier",
    "tuple":[8,"2 * n","3 * n",[1],2,3],
    "before":["*",2,"$0"], "after":["*",3,"$0"],
    "controls":[[[0],0]]
  }],
  "previous":["fee.multiplier"],
  "report":[{"id":"fee.multiplier","severity":"warning","tuples":[[8,"2 * n","3 * n",[1],2,3]]}],
  "preset":"balanced","score":95
}
```

1. First run a real case with `rows` alone. For a read-only shell use
   `printf '%s' '<JSON>' | node <skill-dir>/scripts/check-witness.mjs`
   with literal shell quoting (escape embedded single quotes in JSON
   strings as `\u0027`). Empty rows are invalid. Each tuple gives line, unique original text,
   replacement, arguments, original and changed outputs. Translate the two
   implementations once per row. Every control is `[arguments,expected,caller]`.
   Caller defaults to the helper output `"$out"`. For an outer calculation
   use e.g. `["+",["div",["+",["bits","$0"],7],7],"$out"]`. Reference
   `"$out"` in expected only if the test itself calls the changed helper
   with those arguments. Each check shows original then changed
   `[actual,expected]`. A mismatch on the original requires retracing the
   assertion. Reject caught or unchanged edits. Recalculate wrong outputs.
2. Use one stable id per independent behavior. Rerun surviving rows with
   `previous` set to the earlier supported ids in the same scope. Investigate
   every loss. Keep refutations in the suite map. Never carry a charge from
   an earlier run without fresh evidence.
3. For final preflight supply the proposed score, preset and complete
   ordered report inventory. Copy each checked group's tuples in row order
   under one id. For other findings (including manually checked paths) pass
   only severity. Check those claims separately. Exit 1 reports issues,
   exit 2 invalid input. A score appears only for a consistent inventory.
   Compare the rendered report against it, removing stale examples and totals.
   This calculator cannot inspect prose or certify completeness.

When reporting literal edits, also supply `lines`, a JSON object mapping
one-based line numbers to complete original lines copied from numbered
source. Use one file per replay. With `lines`, pass each report tuple as
a **string** copied verbatim from inside the proposed code span. For the
example above add `"lines":{"8":"return 2 * n"}` and use
`"tuples":["[8,\"2 * n\",\"3 * n\",[1],2,3]"]`. This rejects hidden
prefixes, line mismatches and ambiguous replacements. Never reconstruct
the numbered lines from the examples themselves.

Expressions use safe integers, strings, booleans, positional arguments
`"$0"`, `"$1"`, etc. Wrap literal arrays as `["literal",["a","b"]]`.
Use prefix arrays with binary `+ - * div mod > < >= <= =` (truncation toward
zero, structural equality), lazy `["if",condition,yes,no]`, unary `bits`
(nonnegative bit length), `u16`, `u32`, `i32`, `length` (string code points),
`["stride",string,start,exclusiveStop,positiveStep]` (nonnegative indices),
`["split",string,separator]` (JS literal string separator), unary `slashes`
(JS `/\/+/`), `afterWord` (JS `/(?<=\w)\/+/`), `dropLeadingEmpty`
(remove one initial empty component), binary `slice` (array from index)
and `at` (array element). Never approximate an unsupported regex, overflow,
floating-point operation or property test with an easier assertion.

## Automatic final response filter

For compact source replay, add `"compact":{}` to the source
configuration before discovery. This requires exactly the level-two sections
`Test Suite Map`, `Findings`, `Summary` in order, map content and one canonical
book title followed by ` — ` and a named principle per finding. A host can
pin a required first nonblank map line with `"compact":{"mapOpener":"..."}`.
Keep it unique. Use the host's frozen configuration throughout. The checker
verifies form only. Check principle relevance and map claims independently.
Omit this option for other layouts or legacy replays.

A host with a reviewed source configuration can import `deliveryGate`
from `scripts/deliver.mjs`. Create the filter once with that configuration
before requesting the report. Pass every complete, unmodified Markdown
response to the returned function. Forward only its `markdown` when
`accepted` is true. Block on exceptions, rejection or missing receipts.
Record the two SHA-256 digests and retry after corrections. Never let the
report supply the configuration or replace the controls.

For stream integration pipe one compact source configuration line followed
by the exact Markdown into `node scripts/deliver.mjs`. Forward stdout
only on exit zero. Stderr carries the receipt or failure. The host must
install this filter explicitly. In chat keep using the interactive joint
check. Report host execution, acceptance and interactive checks separately.

The CLI also returns a `proposals` diagnostic for typed AST inputs. Hosts
can request it with `deliveryGate(config, {audit:true})`. It replays up
to 64 recognizable inline edit tuples in document order, including those
in rejected drafts. Compare returned outputs with the actual claim.
Treat missing, malformed, unverified or truncated evidence as unresolved.
A surviving proposal establishes a local example only. Keep valid extra
examples for review when the generated inventory lacks their behavior.
Never remove a supported finding just to obtain an accepted receipt.

Compare sorted `behavior` hashes only under the same configuration digest.
Each hash covers original and edited outputs over every ordered domain
input. If two drafts have the same hashes but different charges, compare
their grouping and severity before delivery. A match on a finite domain
cannot establish global equivalence or an independent scoring obligation.

### Frozen host replay

For a typed AST review, import `freezeReplay` and `prepareDelivery` from
`scripts/joint-gate.mjs`. Save `freezeReplay(config)` with the independently
reviewed inputs before collection. In a fresh process load the same immutable
skill snapshot used by the reviewer. Call `prepareDelivery(config, savedLock)`
before starting a session and pass its exact final Markdown to the returned
function. Stop on preflight failure. Keep rejected receipts and never forward
a draft without acceptance. The lock covers calculator sources and the exact
serialized host configuration including property order. Keep it outside the
reviewer's control. It does not attest to the reviewer's private inputs.

Under the same lock compare accepted receipts by `diagnosis` (risk codes,
T5 groups and severities) and `evidence` (distinct output fingerprints
per group), even at equal scores. Review changes in either. These checks
cannot compare prose or distinguish two non-T5 findings of the same code
and severity. Continue to measure interactive checks separately.

When both passes are required, import `confirmDelivery` from
`scripts/confirm-delivery.mjs` and call `confirmDelivery(gate, markdown, checks)`.
Pass the prepared gate and successful calculator JSON results captured by
the host from this session only. Withhold Markdown on rejection and rerun
the exact final text through source replay, including blank lines. Never
construct the interactive record from the host receipt or reviewer prose.

For a host with a local Node runtime, call `strictDelivery(config, savedLock)`
from the same module before the session. Pass the final text and this
session's successful source receipts to the returned function. Require
matching groups as well as score and digest. Only forward returned
`markdown` when `accepted` is true. A stale digest with matching groups
and score triggers one separate calculator process on the exact final
text. Count `recovered` separately from `interactive`. Missing checks,
changed evidence and failed host replay cannot authorize delivery.

## Reviewed suite evidence

For a single-line `paths` replay only, a trusted host with independent
suite records may add `suite: {site, initial, evidence}` to its source
configuration. Capture `initial` as `Object.values(check(config).groups).flat()`
before adding sibling controls. Keep a nonempty initial inventory, the same
source and the same revision. Add real sibling controls and regenerate
before freezing. Use the same reviewed inputs for joint replay and delivery.

- `site` contains repo, revision, file, one-based line equal to first, and
  source (the exact original line without a newline).
- Each evidence row repeats these fields plus `edited` (the complete changed
  line), `baselinePassed` (Boolean) and `suite` (`passed` or `assertion-failed`).
  Include the original failing test in `assertion` for a caught edit.
  The host must verify provenance, isolation, passing baseline and logs.
  Never supply attestations from the draft or execute text from a finding.
- Every generated and reported edit needs unanimous passing evidence.
  Every removed edit needs unanimous assertion failure. A conflict, missing
  run, unexplained removal or empty result blocks this route. Investigate
  the evidence before retrying. A blocked screen cannot certify a clean suite.

A pass here permits consideration only. Trace the public caller separately.
For other scopes check these conditions manually where records exist.
Keep verified local evidence scoped when full-suite results are unavailable.
