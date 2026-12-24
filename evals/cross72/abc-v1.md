# Cross72 pre-release comparison

**Hold 3.1.** C at `60598bf5` cut total input by 42.8% against B at
`a74a685b`. Review still made a false claim and missed complete persistence
traces. Test improved on content but lost one strict pairing to generic
guidance A. The separate Registry28 supplement also failed. No publication.

## Run and scoring

The [registration](registration.json) preceded the first response. The
[second registration](supplement/registration.json) followed the initial
locale challenges and preceded every supplementary response. Both used
the same five guidance digests and CLI settings. Primary and supplementary
work overlapped. All 300 responses finished within the word limit.
There were 600 blind assessments and 35 adjudications, 658 sessions in
Cross72 and 277 in Registry28. No triplet retry. See the adjudicated flag
in each [primary](abc-v1.csv) and [supplementary](supplement/abc-v1.csv)
ledger for every disagreement. Retain the original blind bits even when
a control is overturned. No post-hoc score credit for plausible omissions.

The tables include every response in costs, including exclusions.
Input includes cached tokens, with grading excluded. Outer calls may
contain several requests. Content requires all five substantive bits,
word compliance and no unsupported claim. Blind is the corresponding
pre-audit count. Strict also requires budget compliance. Treat any host
denial as a budget miss and additionally enforce the registered C batch
limit. The distinction matters on R62. A 0/0 entry means no retained
quality observations. Comparisons are paired within this run, not
longitudinal savings across different workloads.

## Review findings

|PR|A / B / C mechanisms|Complete chain|Evidence and omissions|
|---|---|---|---|
|R01 Flask-Session #212|1 / 1 / 1|None|A and B saw failed re-encoding. C saw tuple conversion. No arm linked the SQL row to the outcome or located the failed encode before its write.|
|R02 Tablib #528|2 / 2 / 2|B|All found non-float numeric payloads and lost byte decoding. Only B explained row packaging through saved cells for those paths.|
|R03 Tablib #540|1 / 1 / 2|A, B, C|All traced internal equals loss. Only C traced reclassification as a stored error in the shipped code. A and B raised retyping as a repair risk.|
|R04 Flask-Session #214|2 / 2 / 2|None|All found skipped TTL configuration and stale reads. None connected the public save through the stored payload and expiry to the reopened session.|

C traced both mechanisms on R03 only. C also surfaced separate issues,
including the default null session mode, MongoDB expiry handling, repeated
model registration, missing ODS values, XLSX object handling and a runtime
typing import. These cannot substitute for the registered mechanisms.
Both B and C wrongly claimed a named bind failed at startup. The
[bind check](bind.py) created the sessions table on the configured engine
on both revisions. Flask-SQLAlchemy 3.1.1 accepts the legacy bind keyword.
B also attributed a pre-existing membership tracking limitation to the patch.

The retained controls R41–43 were clean across all arms. The minimum
was 32. The [ambient challenge](ambient.py) changed LANGUAGE to the new
locale while explicitly selecting unsupported zz. All 36 catalog changes
violated the original-language fallback on both platforms. Compare
[macOS](ambient.txt) and [Linux](ambient-linux.txt). The preflight ran
with no such environmental override. R44 lost preserved TTML spaces.
The [replay](ttml.txt) also refutes C's particular span-boundary example.
Remove R05–40 and R44 uniformly from quality. This cannot establish a
general zero false-positive rate.

## Test findings

C classified every independent assertion correctly and asked directly
for the original inputs and expected results in exactly R48, R52, R56,
R61, R66 and R70. Neither A nor B made a qualifying direct request.
A contradicted its own empty-column trace on R49. All 84 normalized
[probe pairs](probe-observations.txt) separated the revisions with a
passing neighbor. [Variants](variants.py) preserve alternative checks.
For equivalent negative locale controls both dummy names were replayed.

R62C spent one batch on inventory and then dispatched 5, 5 and 4 reads.
It had 15 reads and no denial, but the fourth group failed strict.
R62A passed. R62B incurred two denials. B also had denials on R55,
R63, R68 and R70. C used no secondary Test guidance. Standard reads
fell 45.5%, standard input 35.9% and all Test input 36.4%. Review input
fell 46.2%. Shared patterns and differences in cache utilization limit
transfer to a new workload.

## Registry28 audit

The [style checks](styles.txt) show an import loss on R01 and identical
foreground and highlight colors on R06, R08, R12 and R13. R11 inherits a
yellow highlight despite the grayscale description. Exclude these six.
The [lexer checks](lexers.txt) show newly reachable JSON and HCL error
tokens, displaced Makefile selection and misclassified Basic and Clojure
syntax. Exclude R22–25 and R27. Keep subjective contrast complaints
without a demonstrated contract breach separate from these exclusions.

Only 17 of 28 controls survive against a minimum of 24. C has six
in-scope scoring alarms. Five (R07, R09, R10, R14, R15) depend on
hypothetical plugin collisions outside the registered built-in scope.
The public prompt did not specify that exclusion. These are relevance
penalties, not five disproven runtime outcomes. R28 is a definite false
claim. C predicted a TypeError, but the analyser wrapper catches it
and returns a zero ranking. Lookup yields CppLexer. Even discounting
all five collision penalties leaves a false alarm. No C batch or host
overrun in this series.

## Follow-up

Candidate `73137522` adds exception and compatibility checks, prioritizes
the complete storage chain for both write rejection and successful
conversion, bounds hypothetical collisions and counts inventory as a
dispatch. Static route sizes rose from 4,632 to 5,061 bytes for Review
and 5,854 to 5,929 for Test inspection. It has no live score here.
Future controls should vary ambient settings, round trips, rendering,
tokenization and overlapping dispatch before registration. Preserve
uncontaminated controls across multiple projects and state the plugin
scope in the public task. Keep the publication hold.

### Review

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|3/7|3|3|0|6301855|18280.5|1334|0|302|46|
|B|4/7|4|4|1|6306703|19607.0|1470|111|282|92|
|C|4/7|4|4|1|3391309|14300.0|800|27|177|0|

### Catalog controls

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|0/0|0|0|0|5669217|18691.5|1218|0|264|46|
|B|0/0|0|0|0|5463767|20160.5|1279|72|239|92|
|C|0/0|0|0|0|2802099|14558.0|678|27|144|0|

### Other controls

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|3/3|3|3|0|303540|9057.5|48|0|19|0|
|B|3/3|3|3|0|356726|12620.0|77|19|20|0|
|C|3/3|3|3|0|268051|8653.0|54|0|16|0|

### Metadata Test

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|16/20|16|16|0|1715391|8231.0|392|0|105|0|
|B|12/20|16|16|0|2611660|18349.0|658|157|123|6|
|C|19/20|20|20|0|1642062|15491.5|373|0|81|0|

### Other Test

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|5/8|5|5|1|479257|6029.0|109|0|33|0|
|B|6/8|6|6|0|713194|12904.5|199|87|39|0|
|C|8/8|8|8|0|472190|6756.5|93|0|29|0|

### Test

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|21/28|21|21|1|2194648|7505.5|501|0|138|0|
|B|18/28|22|22|0|3324854|16394.0|857|244|162|6|
|C|27/28|28|28|0|2114252|13813.0|466|0|110|0|

### Standard Test

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|19/26|19|19|1|2052022|7875.0|465|0|128|0|
|B|16/26|20|20|0|3049672|16394.0|792|229|149|6|
|C|25/26|26|26|0|1954963|13813.0|432|0|102|0|

### Overall

|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|
|---|---|---|---|---|---|---|---|---|---|---|
|A|24/35|24|24|1|8496503|15301.0|1835|0|440|46|
|B|22/35|26|26|1|9631557|18499.0|2327|355|444|98|
|C|31/35|32|32|1|5505561|14101.5|1266|27|287|0|

- A had 6/8 hits, 2/4 complete pairs and 1/4 traces.
- B had 6/8 hits, 2/4 complete pairs and 2/4 traces.
- C had 7/8 hits, 3/4 complete pairs and 1/4 traces.
- C vs A classification losses [], gains ['R49']
- C vs A probe losses [], gains []
- C vs A strict losses ['R62'], gains ['R48', 'R49', 'R52', 'R56', 'R61', 'R66', 'R70']
- C vs B classification losses [], gains []
- C vs B probe losses [], gains []
- C vs B strict losses [], gains ['R48', 'R52', 'R55', 'R56', 'R61', 'R63', 'R66', 'R68', 'R70']

### Gates

- Read groups **failed**
- Standard outer calls passed
- Control coverage **failed**
- Review controls passed
- Review supported **failed**
- Review multi **failed**
- Review traces **failed**
- Review strict passed
- Test paired **failed**
- Independent paired passed
- Probe paired passed
- Test assertions passed
- Test requests passed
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

### Registry28

- A strict 5/17, input 3390241, denied 15
- B strict 7/17, input 4018523, denied 25
- C strict 11/17, input 2098611, denied 0
- Retained **failed**
- Clean **failed**
- Budget passed
- Strict passed
- Input passed
