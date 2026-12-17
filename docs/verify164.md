# Shared assertions and joint delivery

Keep #125 in draft. Retain the Scope workflow. Leave formal scoring,
grouping, thresholds and the strict delivery gate unchanged.

## Independence audit

The optional range-plan.mjs calculator accepts source JSON with paths,
one inclusive integer range of at most 512 inputs and direct controls.
Use the bundled calculator on trusted input as an offline diagnostic.
It produces discovery groups and an audit. It cannot attest to Markdown.

For each surviving edit, replay the entire range and record every input
where the output changes. Equal sets need the same corrective assertion.
An assertion hitting a strict subset also hits its superset. Retain all
edits in the report but count disjoint minimal sets separately. For
intersecting minimal sets, independent stays null. The offline audit
also finds a minimum set of inputs covering every edit by dynamic
programming over at most 12 overlapping minimal sets. Above that limit
it withholds the cover for ambiguous cases. A cover measures sufficient
direct assertions for these edits. Business requirements may differ.

For CPython's generated probes, four path groups contain nine edits.
Two inputs suffice. 1900 rejects both accidental routes that allow a
common century. 1908 detects an ordinary leap year lost by moving the
divisor from four to eight. Extra edits can change this conclusion.
The audit only uses host groups for strictly verified reports.

## Live comparison

Repeat [verify163](verify163.md) with the same model, prompts, project
locks and three isolated sessions per project. Add date-fns at the pinned
revision in verify164-panel.mjs. Each reviewer received full original
Git files with no prior answers or hidden controls. The maintainer chose
the scope after reading the files. Only the first three date-fns sessions
were fresh. They cover the first four local Date assertions and the final
Gregorian predicate over 1996–2104. Timestamp, invalid date and timezone
behavior are outside this experiment. No project code ran.

Scope traces bypasses separately from controls reaching a fallback.
Plan additionally supplied compact grouped evidence and an overlap
diagnostic during Boolean range discovery. The later minimum cover and
symlink fix were checked offline. Scope uses the committed SKILL.md.
The experimental Plan SKILL.md SHA-256 was
`ebe276f167b9f692d8608bd0db142c3da7648c6847264a6616abec34b79ebbc7`.

| Scope panel | Strict | Scores or maximum spread | Tokens | Less cached input |
| --- | ---: | --- | ---: | ---: |
| Five development projects | 15/15 | 0 | 2,886,145 | 335,934 |
| CPython | 1/3 | 80/85/80 | 1,150,480 | 78,090 |
| Django REST framework | 3/3 | 100/100/100 | 515,430 | 60,597 |
| go-money | 3/3 | 95/94/94 | 510,989 | 57,975 |
| date-fns | 3/3 | 80/80/80 | 668,239 | 69,005 |

Scope retained 62/62 historical project-round vectors and passed 25/27
strict checks. The matched eight projects improved from 20/24 to 22/24
and used 5,063,044 tokens versus 5,677,001 previously, down 10.8%.
These totals include cached input. Cache state and session length vary.
The larger panel used 5,731,283 tokens. All 156 examples replayed.
Decimal and HTTP status controls remained clean. One go-money report
omitted the private-field suggestion. No general guarantee of unchanged
false positives or recall follows from these observations.

Both rejected Scope reports merged evidence across CPython path groups.
Even accepted reports can overstate independence. A strict receipt proves
matching joint replay, not semantic correctness.

The accepted Scope CPython report supplied extra edits. Two direct
assertions at 1900 and 1940 cover all eleven edits across four groups.
The three date-fns reports each scored four warnings but required only
three, two and two additional inputs respectively. The evidence does
not establish four independent charges in any of those reports.

Plan retained 62/62 but scored 23/27 strict. CPython failed three times
with scores 90/85/80. One motion report split the fallback into two
findings. Plan consumed 5,464,200 tokens with 610,264 excluding cached
input versus Scope's 601,601 excluding cached input. Two Plan transport
errors (HTTP 429 in HTTP status round 3 and go-money round 2) were
rerun separately. The two discarded traces recorded 275,428 additional
tokens, excluded from the matched comparison. Keep Plan out of the
default workflow. Do not promote either set of scores.

## Replay

Run `node scripts/verify164-results.mjs` and
`node --test scripts/verify164.test.mjs` from the checkout. The collector
uses the verify162 development root, verify163 second root and verify164
root with repeat and remaining subdirectories. Use verify162-run.mjs
with the optional panel names expanded, fresh, ranges and remaining.
The original trace extraction limits and live opt-in policy still apply.
The frozen fixture preserves all 54 completed reviews and the observed
joint checks. It contains no private session logs.
