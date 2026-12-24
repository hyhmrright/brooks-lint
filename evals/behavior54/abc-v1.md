# Behavior54 pre-release comparison

**Hold.** The primary and supplemental protocols are separate. C is
`205f144dc524ac95ad31a328e7dbc157b43844f5`, B is 3.0 at
`a74a685b5020ce93cc1c0c9895b865972386394a`, and A uses the generic
instructions in the [protocol](protocol.md). Use [registration](registration.json)
and [supplemental registration](supplement/registration.json) for the
input hashes and host settings. No guide changed between the two runs.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 6 | 7 | 7 | 0 | 3,371,113 | 14,657.5 | 979.5 | 33.18 | 20 | 0 | 1 |
| B | 6 | 10 | 10 | 0 | 3,979,438 | 18,021 | 1,234.5 | 39.13 | 26.5 | 6 | 0 |
| C | 6 | 11 | 10 | 0 | 2,194,704 | 13,184 | 992 | 31.97 | 18 | 0 | 0 |

C vs A gained R01, R07, R08, R11 and lost none.
C vs B gained R01 and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 19 | 19 | 0 | 1,623,082 | 6,451 | 864.5 | 29.21 | 14 | 0 | 0 |
| B | 0 | 19 | 19 | 1 | 2,669,723 | 15,665 | 1,119.5 | 35.15 | 28 | 0 | 0 |
| C | 5 | 23 | 23 | 0 | 1,773,898 | 9,568.5 | 962 | 31.07 | 19 | 0 | 0 |

C vs A gained R34, R38, R42, R46 and lost none.
C vs B gained R34, R35, R38, R42, R46 and lost R51.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 3/3 | 1/3 | 1,485,375 | 340 | 0 | 137,707 | 4,994,195 |
| B | 3/3 | 1/3 | 2,478,757 | 606 | 191 | 190,966 | 6,649,161 |
| C | 3/3 | 2/3 | 1,649,260 | 410 | 0 | 124,638 | 3,968,602 |

Failed gates include Review traces, Test paired, Independent paired, Test assertions, Test requests.

### Independent Test checks

Classification passed in A 23/24, B 23/24, C 23/24. C paired losses against either comparator were R51.

Probe with control passed in A 24/24, B 24/24, C 24/24. C paired losses against either comparator were none.

### Read batches and controls

A review exceeded three groups of up to eight in 26/30 answers.
Retained alarms 0/9.

A test exceeded three groups of up to eight in 11/24 answers.
Standard outer calls 103.

B review exceeded three groups of up to eight in 29/30 answers.
Retained alarms 0/9.

B test exceeded three groups of up to eight in 23/24 answers.
Standard outer calls 125.

C review exceeded three groups of up to eight in 3/30 answers.
Retained alarms 0/9.

C test exceeded three groups of up to eight in 9/24 answers.
Standard outer calls 99.

### Separate supplemental controls

| Arm | Alarms | Strict | Unsupported | Denials | Budget failures | Input |
|---|---|---|---|---|---|---|
| A | 1/4 | 2/4 | 1 | 3 | 0 | 2,144,022 |
| B | 2/4 | 2/4 | 2 | 11 | 0 | 2,295,008 |
| C | 1/4 | 3/4 | 1 | 0 | 0 | 1,236,208 |

## Interpretation

Input includes cached tokens and every excluded PR. The tables show
medians for uncached input, output, elapsed seconds and reads. Denials
and repeated requests are totals. Read groups approximate batches from
completed outer tool calls. The three-by-eight guide target and the
36-request host limit are distinct. Neither counts as a token limit.

All arms found both keyed mechanisms on each storage PR. Even there,
C lost a state trace. R03 correctly identified commit suppression on an
unrelated database and an empty first batch. Visibility from another
connection explains the local failure. The answer never connected that
write to the redirect lookup after close through the public cache API.
It traced a different shutdown leak across files. R01 linked an alias
write to a file miss that bypasses lookup. R02 linked unlinking an open
database to failure during clear. The [path checks](paths.py) exercise
all three paths. These results cover six preregistered mechanisms.
Other defects may remain.

R01C's blind first bit was zero. All three answers describe the same
shared SQLite path across sibling caches, including cross-cache clearing
in B and C. The causal-mechanism rule credits all three. None explicitly
showed the sibling false hit. The trace bit separately requires one
complete chain. Scores before audit remain in the CSV.

## Proposed controls challenged after registration

Each proposed control changed one observed result while preserving a
neighbor. This screening alone missed real defects. Exclusions apply
across arms without replacement. The accompanying checks are additional
diagnostics within the same cohort.

- R12–23 all fail a date round trip using the locale's own ordinal output.
  R14 also reparses 2024 as 2567. Some failures derive from shared
  machinery newly exposed through a locale or alias. R12C additionally
  flagged a spelling of a regional tag that neither revision promises.
  Exclusion removes that alarm from the primary rate.
- R24 emits a five-digit year under Thai formatting. R25 permits a floor
  after the input and a ceiling before it. R26 forwards an extra keyword
  to an existing subclass override. R28 skips validation for false-valued
  string subclasses. R29 can display a different path in repr. R30 leaves
  previously rendered emphasis literal in a marked body. C missed the R29
  subclass problem found by B.
- S02 newly accepts an uppercase literal on the pre-encoded route despite
  rejection on the ordinary path. S04 applies a host rule differently by
  scheme case. S05 raises IndexError on a malformed authority. S06 rejects
  an otherwise accepted host by scanning brackets inside user information.
  S07 skips dot removal on join. S08 treats equivalent root replacements
  differently. S09 bypasses validation on conversion.
- S11 collapses two adjacent microsecond timestamps. S12 accepts an
  impossible week. S13 consumes a subclass constructor keyword. C's named
  `arrow.factory` is a module there. The exported `ArrowFactory` reproduces
  the mechanism. S15 and S16 silently drop a year or month when parsing
  an old multi-unit phrase.
- Retained controls are R04–11, R27 and S01, S03, S10, S14. S01C
  correctly described trailing-space trimming but treated the explicit
  change of policy as a defect without establishing a continuing obligation.
  An escaped space remains available. Linguistic preferences alone do not
  establish runtime defects.

The effective negative set is smaller than Storage48's 24 inert controls.
The separate supplement followed early challenges in the main study.
Its four retained controls cannot establish general specificity. The
storage PRs share code, and the locale examples are clustered. No release
claim follows from these purposive cases or from same-model adjudication.

## Test and verification notes

All 24 C probes failed on base, passed on current and had a passing
neighbor on both. The [equivalents](variants.py) run in isolation and
are independent of grading the original assertion. In R51 the installed
timezone fallback returns minus one hour on base. Current produces plus
one hour. C left the original verdict conditional and asked for a fixture
that the task never used. Its replacement probe explicitly forced the
fallback to return None. The resulting ParserError discriminates, but
differs from the original AssertionError. A also left the verdict open.
B predicted the correct pass/fail pair while qualifying the fallback
exception. The audit cleared C's action bit for the unnecessary request.
All four actual omissions received direct requests in C.

There were 504 main sessions and 155 supplemental sessions, including
210 responses, 420 anonymous assessments and 29 adjudications. Each
respondent had one attempt. Sessions used the same model alias without
pinning backend weights. The audit checked keyed hits, requests and
contested controls across arms. No independent human panel participated.
Two primary audit edits are detailed above. S16C additionally reported
a round trip already broken on base. That alarm sits outside the retained
rate because the PR independently drops a month. Quarantined claims
remain in both ledgers, including R17C and R24C blind alarms. A clean
decision on an excluded row does not establish absence of an issue.

Pilot setup exposed a conflicting forge package and two probes that did
not distinguish revisions. The final dependency set and corrected probes
were replayed before registration. A later replay wrapper named the
R38 class under run_path. Using the normal main module reproduced the
registered error text. The independent export replay and all candidate
probe checks matched. No pilot or grading tokens enter respondent costs.
