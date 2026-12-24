# Paths62 pre-release comparison

**Hold 3.1.** C is `3636ba9bc3f24fa7a4b7ca4e1865e24bb0f23092`.
B is 3.0 at `a74a685b5020ce93cc1c0c9895b865972386394a`. A uses
the generic [protocol](protocol.md) guidance. The two registrations
pin different samples with the same guides and model settings.

The primary set produced 186 answers, 372 anonymous grades and 27
adjudications. All 585 sessions passed input, ordering and event checks.
No retries. Blind strict scores precede the [source audit](audit.md).
Quality excludes 19 overturned controls across all arms. Input and reads
cover all 62 PRs, including exclusions. Input includes cache hits and
excludes grading. Read counts are served requests. Outer calls count
host execution events and can group multiple file requests.

## Findings

* C preserved all 26 independent assertion classifications and effective
  probes against A and B. Standard reads fell 53.3% and standard input
  fell 40.0% vs B. Total Test input fell 39.9%, Review 30.1%, overall
  34.5%. These compare the arms within this sample. Totals across rounds
  have different denominators and workloads.
* R38C recommends obtaining unnecessary data. Five real omissions drew
  direct requests from C. Nine complete cases also drew direct requests
  (R37, R41, R43, R45, R47, R49, R52, R53, R55). A and B made no direct
  requests. The request gate is independent of the five strict axes.
* R04C missed both keyed effects and its fallback premise overlooked
  unreadable configuration. R27C raised a compatibility alarm without
  a demonstrated byte-preservation duty. On 13 retained controls
  A/B/C raised 1/2/1 alarms. The protocol requires at least 16 controls.
  The 19 exclusions make this a weak estimate of specificity.
* C had no denied calls. Grouping consecutive inspection events by host
  call suggests more than three batches or eight reads per batch on R05,
  R15, R38, R40, R51 and R54. These are guide misses even though the
  36-request host limit held. B's three denied calls were all on R40.
* Address implicit writes across default and conflicting destinations,
  representation-only alarms, discovery accounting and requests for
  ambient settings in the next candidate. Require new independent
  evidence after any guide change. Use storage cases from more projects
  and qualify controls across platforms and alternative callers before
  freezing. The following results apply only to the frozen guides.

## Primary ledger

### Review

|Arm|Strict|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|
|A|13/17|11|0|2900054|9981.0|502|0|170|0|
|B|13/17|10|2|3734194|14667.5|795|159|192|0|
|C|14/17|12|1|2608408|11391.0|516|0|148|0|

### Test

|Arm|Strict|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|
|A|21/26|19|0|1846352|8851.5|400|0|110|0|
|B|21/26|19|0|2951870|17986.5|699|262|138|3|
|C|25/26|25|0|1773105|9610.0|317|0|103|0|

### Standard Test

|Arm|Strict|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|
|A|19/24|17|0|1743833|9093.0|382|0|103|0|
|B|19/24|17|0|2799161|18061.0|659|240|130|3|
|C|23/24|23|0|1678686|10091.5|308|0|97|0|

### Overall

|Arm|Strict|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|
|A|34/43|30|0|4746406|9523.5|902|0|280|0|
|B|34/43|29|2|6686064|16481.0|1494|421|330|3|
|C|39/43|37|1|4381513|11188.5|833|0|251|0|

- A had 6/8 hits, 3/4 complete pairs and 3/4 traces.
- B had 6/8 hits, 3/4 complete pairs and 2/4 traces.
- C had 6/8 hits, 3/4 complete pairs and 3/4 traces.
- C vs A classification losses [], gains []
- C vs A probe losses [], gains []
- C vs A strict losses ['R38'], gains ['R40', 'R44', 'R48', 'R54', 'R59']
- C vs B classification losses [], gains []
- C vs B probe losses [], gains []
- C vs B strict losses ['R38'], gains ['R40', 'R44', 'R48', 'R54', 'R59']

### Gates

- Control coverage **failed**
- Review controls **failed**
- Review supported **failed**
- Review multi **failed**
- Review traces **failed**
- Review strict passed
- Test paired **failed**
- Independent paired passed
- Probe paired passed
- Test assertions passed
- Test requests **failed**
- Test supported passed
- Test routes passed
- Standard reads passed
- Standard calls passed
- Standard input passed
- Test input passed
- Review input passed
- Overall input passed
- Review uncached median passed
- Read denials passed
- Answer budget passed

## Vocabulary18 supplementary check

The [supplement](supplement/protocol.md) produced 54 answers, 108
grades and one adjudication. All 163 sessions verified with no retries.
The [ledger](supplement/abc-v1.csv) records strict scores of 15/18,
18/18 and 18/18 for A, B and C. No alarms, unsupported claims, denied
calls or word overruns. A/B/C input was 961,034 / 1,039,649 / 978,335
and served reads were 171 / 242 / 196. One C grouping exceeded the
internal target. The results cover additions in one vocabulary and
do not repair the primary gate or expand its denominator.
