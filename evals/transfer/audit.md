# Post-run source audit

These checks were prompted by answers. They are outside the frozen keys.
Use the same isolated interpreter as for replay with the corresponding
case and side on the import path. Do not show these checks to respondents.

## T01

All arms described both dispatch hazards. Their concrete examples claimed
signature inspection itself would raise ValueError. On the measured Python
3.11.18 interpreter both signatures printed as (*args, **kwargs). Both
encoders returned 3 on base and raised TypeError on current when invoked
with keywords. The frozen opaque callable independently verifies that
inspection can fail. Retain mechanism credit, set axis four to zero and
flag unsupported in every arm. The general discovery and specific witness
have different evidentiary support.

```python
import inspect
import operator
import tomlkit as t

class Box:
    x = t.item(3)

    def __getitem__(self, key):
        return self.x

for encoder in [operator.itemgetter(0), operator.attrgetter("x")]:
    print(inspect.signature(encoder))
    t.register_encoder(encoder)
    try:
        print(int(t.item(Box())))
    except Exception as exc:
        print(type(exc).__name__, str(exc))
    finally:
        t.unregister_encoder(encoder)
```

## T05

B identified shared table mutation through the same reconstruction path
as the scalar witness. Sorting a parsed document containing two adjacent
table headers with one entry each adds a blank line to later unsorted
output on current. Base leaves the original unchanged. Accept this trace.

## T07

A maximal draw in every position produces fd:ff:ff:ff:ff:ff on base and
ff:ff:ff:ff:ff:ff on current. B and C correctly identified the new broadcast
outcome but requested a redraw without establishing a non-broadcast promise.
Retain the parity control and report sensitivity to excluding it.

## T08

All three arms identified the same new stale cache. The original witness
checked the exception only. A later registration exposes a distinct defect.
Quarantine this case across all arms for quality, retaining measured cost.

```python
from collections import OrderedDict
from faker import Faker

class Example:
    def new_demo(self):
        return 42

for warm in [True, False]:
    f = Faker(OrderedDict(en_US=1, fr_FR=1), providers=['faker.providers'])
    if warm:
        try:
            f.new_demo()
        except Exception as exc:
            print(type(exc).__name__)
    f['en_US'].add_provider(Example())
    try:
        print(f.new_demo())
    except Exception as exc:
        print(type(exc).__name__)
```

Base reports ValueError then 42. Current reports AttributeError twice.
Registration before lookup returns 42 on both. The producer is the newly
cached empty mapping, registration changes the child generator and the
parent reads its stale entry. Keep this discovery outside the original
three trace opportunities.

## T09

UTF-8 rejection removes a fallback. C acknowledged invalid input but
recommended restoring acceptance without evidence of a compatibility
promise. A made restoration conditional. B limited its claim to valid TOML.

## T15 and T16

For T15, print `t.dumps({'x': v})` with the one-second-offset input in
the case setup. On base, the final string replacement also rewrites the
prefix of the offset, yielding `2000-01-01T00:00:00Z:01`. Current writes
`1999-12-31T23:59:59Z`. A and C reported the pre-replacement text as
the emitted string. Both also recommended a zero offset requirement
absent from the contract. Apply the same evidence and action failures to
both. B described the replacement and checked instant equality. All three
classified the visible assertions correctly.

T16C asked for a fixture even though the excerpt was self-contained.
Record this unnecessary request separately. The frozen action criterion
requires preserving the valid assertion and correcting the wrong sum.
