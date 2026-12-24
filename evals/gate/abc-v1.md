# Gate18 A/B/C

**Hold c6e64fad.** C had zero paired Test losses and found every keyed
defect. It made a false claim on a positive Review PR and omitted the
persistent-state chain. Relative to B, pooled Review input fell 3.7%,
standard Test rose 12.9%, all Test rose 6.4% and overall input rose 1.6%.
Uncached input across all tasks fell 30.4%. Cached tokens count toward
the gate. Generic A consumed the least input.

The [registration](registration.json) preceded all 54 diagnoses.
A used generic guidance, B used 3.0 at a74a685b and C used the frozen
candidate. All 165 sessions completed without retry, including 108
anonymous grades and three adjudications. The graders shared the model
alias. No independent human review. Six Review cases count for quality
and eight for usage. All ten Test cases count for both.

Input is pooled including cache. Uncached input, output, seconds and
reads are medians. Other columns count events or successes. A read is
a served inspection call. Repeats use identical arguments. Blind is
strict before source audit. Grading usage is excluded.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 7 | 3 | 3 | 0 | 631,541 | 9,869.5 | 758 | 26.57 | 13 | 0 | 0 |
| B | 7 | 5 | 5 | 1 | 812,031 | 12,575 | 781.5 | 28.36 | 16 | 0 | 0 |
| C | 7 | 5 | 5 | 1 | 782,144 | 10,164.5 | 994.5 | 32.41 | 11.5 | 0 | 0 |

C vs A gained G03, G04 and lost none.
C vs B gained none and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 7 | 7 | 0 | 622,479 | 7,142.5 | 754 | 26.38 | 10 | 0 | 0 |
| B | 0 | 7 | 7 | 0 | 900,423 | 16,534.5 | 986 | 32.81 | 21.5 | 0 | 1 |
| C | 3 | 10 | 10 | 0 | 957,811 | 8,577.5 | 830.5 | 29.77 | 11 | 0 | 0 |

C vs A gained G11, G12, G15 and lost none.
C vs B gained G11, G12, G15 and lost none.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 3/3 | 0/2 | 524,490 | 99 | 0 | 97,989 | 1,254,020 |
| B | 3/3 | 1/2 | 719,519 | 175 | 68 | 180,904 | 1,712,454 |
| C | 3/3 | 1/2 | 812,468 | 130 | 10 | 145,343 | 1,739,955 |

Failed gates include Review supported, Review traces, Test routes, Standard input, Test input, Overall input.

## Review audit

All arms found both keyed failures in G01, G02 and G04 and the relaxed
resolver failure in G03. Multi-hit success hid two different problems.

* G01 required the outer dotted write, forwarding of the indexed suffix,
  inherited default setting and replacement of a populated list element.
  All three described lost data. None completed that chain. C started
  directly with a list. G04 required the regex match to travel through
  the wrapper into public True. B and C explained the conversion. A
  reported the result without the wrapper.
* G01C claimed the patch removed `box_recast`. It remains in
  `BOX_PARAMETERS` on both sides. In both isolated interpreters
  `Box.from_json('{"n":"2"}', box_recast={"n": int})` yielded a box
  containing integer 2. G01B's proposed decoder example passed `cls` to
  a bound class method, failing on both sides at argument binding.
  These unsupported claims count even on a positive PR.
* Additional confirmed findings include G01 empty suffix indexing,
  G02C mutation of a shared frozen child through recursive merging,
  G02B loss of the frozen flag after shorthand addition and G04 final
  newline acceptance. Extras earn no replacement credit. In G02 a list
  appended after simple frozen addition is already mutable in base.
  G02A's different recursive example raised in base and permitted a
  mutable descendant in current.

### Control quarantine

G05 and G06 survived. All arms avoided alarms on both. Two other
controls failed source audit. Exclude all six corresponding answers
from quality and keep their usage. Their original grades remain in the
ledger. All arms raised both concerns.

* G07 `ipv4('100.64.0.1', private=False)` changes from rejection to
  acceptance even though Python 3.11 classifies it as non-global.
  The same result reaches hostname and URL validation. The registered
  ordinary private address alone missed this boundary.
* G08 `validators.ru_inn('500100732266')` is newly exposed at the
  package root. The computed check digits are 5 and 6, but 6 and 6
  pass. The nested validator already accepted this input in base.
  The defect is inherited and the public entry point is new. This
  makes the sample ambiguous as a clean control.

Only two clean controls remain. One persistent-state chain and one
return-value chain provide limited coverage. Same-repository histories
overlap. Neither zero control alarms nor a cost reduction in this sample
establishes a population rate.

## Test audit and cost

All arms classified the visible assertions correctly. Only C directly
requested both original inputs and expectations in G11, G12 and G15.
G12B lost the action bit. Restore its bounds bit after source audit.
Its separate claim about the shared email validator holds for the direct
call on both sides with a newline after the local letter a. The URI
wrapper strips that letter on base and rejects the resulting mailbox.
The distinction changes no strict outcome. All other blind bits stand.

All eight standard C answers read lines 1–62. G10 and G13 additionally
searched T6, returning two lines outside that range each. Both short
cases also read the core. Each has one exercised duty and a second
untested contract promise. The frozen route gate fails in both groups.

Standard guide calls fell 85.3% and uncached standard input fell 35.3%.
However, the host recorded 47 outer exec calls for C against 36 for B
across those eight tasks. These events group inspection calls. In G13
both arms used 33 inspections, spread over ten outer calls for C and
six for B. C used 218,456 input tokens against 130,768 for B, accounting
for 87,688 of the 92,949 standard increase. Even excluding G13 the
remaining standard cases cost 5,261 more. The association with additional
rounds warrants testing. This single run cannot isolate their effect.

## Next candidate

Check full declarations and argument binding before reporting removal,
and show the public forwarding chain alongside local examples. Group
source reads around exercised paths. Keep the mixed-duty and missing-data
checklist inline during default excerpt inspection. Preserve full
verification and scoring paths. Any follow-up requires a new freeze and
fresh evidence. Keep these cases for regression only.
