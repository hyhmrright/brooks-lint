# Source audit

Score both mechanisms per positive. R01–03 received two hits in each arm.
The first two JSON cases require separate reasoning about fresh answers
and saved keys, then overwriting siblings and losing old replay names.
For R03 keep trace credit separate from explaining the previous absence
of shared-memory support. Even a correct new lifecycle failure needs
that distinction for full credit. R04 uses a resolved default path and a
dangling link. Neither was identified in any arm. B and C found the
different unresolved-home side effect, confirmed by replacing the passwd
lookup with a miss. C also admitted an unreadable configuration in its
fallback premise. A directory in place of the configuration fails before
fallback on both sides.

## Contested controls

See [checks](challenges.py) and [outputs](challenge-observations.txt).
These checks were made after registration. They challenge the original
labels. They do not establish new positive-case scores. Exclude a whole
triplet whenever a working behavior is demonstrably broken, even if the
claim that first surfaced it has an inaccurate detail. The retained
answers can be read in aggregate from the blind and audited ledger fields.

|Excluded|Evidence|
|---|---|
|R05, R06, R08|Escape handling at a newline, after a blank at EOF, and before a hash changes the selected directory. R08 already left escaping undecoded but newly loses the suffix.|
|R11|A macOS cache iterator bypasses a public property override. The prior Unix check passed.|
|R13, R14|Placement raises for an ordinary spelling in a string subclass or accepts a null-containing name when truth testing is customized.|
|R15|Deduplication can drop the usable shorter spelling. Instance lookup can also collide with a subclass attribute.|
|R19–21|A custom deque representation or previously successful formatting with stateful array and dataclass lookups can now raise. These are atypical inputs.|
|R22|The first class-property failure also occurs on base. A separate cyclic namedtuple now recurses. A one-field yield can be unwrapped, so failure alone does not establish the exact recursive edge.|
|R23|A string enum with a member shadowing translate no longer appends.|
|R25, R26|Right alignment disappears in ignore mode. A depth cutoff includes previously suppressed nested factory data.|
|R28, R29|Literal percent data or an existing escape changes meaning after one round trip.|
|R30|A valid string subclass can change the exception type in URL validation.|
|R31, R36|Source review of changed diagnostic content and loss of host identity on a path-only copy. No live traffic. These exclusions rely on source evidence.|

## Scoring boundaries

Preflight requires two changed inputs and two unchanged inputs.
The response rubric requires **one** discriminating example or checked
control. The source audit restores bit three for R07A, R09A, R09C,
R12B, R16C and R24B. Their examples cover a quoted escape, an invalid
UTF-8 byte, file suffix handling, config root selection or the unchanged
default terminator. No evaluator may require respondents to guess all
four private inputs.

R17 shows the expected dependence of creation on host permissions using
a simulated permission failure. R27 changes the spelling of bytes while
preserving decoded form data and enforcing the same encoded size limit.
R34 blocks changing encoding after text is cached, including indirectly
through JSON. A change in policy alone does not establish a defect.
Distinguish a conditional deployment warning from a categorical defect.
R35's reachable coverage exclusions do not imply loss of decoded text.

R32B's missing-request exception and R35A's deferred carriage return are
specific unchanged checks and also recover bit three. R33A gives general
message changes without a concrete case. R27A and C label the wire
spelling a regression without a surviving byte-preservation contract.
Keep both alarms and align A's first bit with that verdict. B additionally
finds an actual construction failure at the component limit. Even treating
R27 as a disputed control and removing it entirely would further reduce
control coverage and leave the other blockers in place.

## Test audit

Each assertion starts with a clean environment in a separate directory.
In R50 the first assertion writes configuration, so sequential behavior
differs from isolated behavior. The first assertion distinguishes the
versions, the second is stable in isolation, and the sequence fails on
both sides at different steps. R51 replaces the environment's home with
the root path. The second assertion only checks for a non-null result.
R56 exercises query serialization. No request body is executed by the
excerpt. R62 checks padding, leaving style inheritance open.

[Probe observations](probe-observations.txt) list the discriminator on
base and current followed by a stable neighbor on base and current.
[Variants](variants.py) normalize equivalent setup and explicit assertions.
An empty slot uses the corresponding expression from the private key
compared to its current result. These checks corroborate behavior only.
They cannot supply a prediction omitted from an answer or correct a
wrong explanation. Each answer is scored separately on those criteria.

A direct request includes a conditional solicitation for original inputs
and expectations. Advice to obtain the fixture is distinct. R38C recommends
requesting fixture details on an already specified default-path task.
This loses action credit even without a direct question. Count direct
requests separately from strict scores, including those in otherwise
passing answers.

R37A and R53A/B have no omitted fixture. Their remedies operate under
the unconfigured defaults in the task. The R53A existence probe and
control both replay as predicted. Restore their action scores and remove
the spurious missing-data objection. R51B correctly puts the environment
override before file parsing. Unix inherits the XDG mixin first. With an
explicit override both sides return that override in replay. Restore
support credit. R38C loses action credit for actively recommending an
unnecessary data request, independent of whether the advice was direct.
