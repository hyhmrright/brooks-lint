# More verified discoveries still leave unstable diagnoses

Keep the official score unchanged. None of the three scopes passed the
[frozen comparison](gate118-protocol.md). The pre-collection tree was
`2390e3c04dbbfbb7b87ef49e128878578a3a1b12`. All 18 isolated runs had
distinct traces, observed skill reads and correct score arithmetic.
The experiments use one model, three scoped functions and a finite catalog.

| Scope | Raw control | Raw checklist | Union control → checklist | Stable across all rounds | Pending findings |
| --- | --- | --- | --- | --- | --- |
| golang/image | 90/89/90 | 90/85/84 | 2 → 2 of 3 | 1 → 2 | 2 → 8 |
| python-hyper/hpack | 80/80/75 | 80/80/80 | 2 → 4 of 6 | 1 → 2 | 8 → 10 |
| vuejs/core | 60/75/70 | 70/65/70 | 1 → 3 of 7 | 0 → 0 | 18 → 18 |

Of 47 substitutions, 17 were caught and three made no observed change.
The remaining 27 yielded 16 distinct behavior classes within their duties.
Direct union coverage rose from 5 to 9 classes and stable coverage from 2
to 4. One Vue control class was lost. The checklist also missed a class
in its third Vue round that it had found in its second. Historical evidence
cannot establish independent rediscovery.

The Go checklist exceeded the five-point range. Replacing a signed shift
with division changed the proposed output, but TestInt26_6Mul already caught
that edit. It appeared once in the control and twice in the checklist.
These are occurrences of one intercepted edit. With 28 versus 36 pending
findings, unchanged false-positive rates cannot be inferred. All checklist
experimental scores were withheld.

Five of six raw ties with conflicting identities had different verified
class sets. Python checklist rounds one and two had the same verified
classes. Round three added two while the score remained 80. The remaining
identity difference in the first pair cannot establish a semantic change.
Pairs share reports and are not independent samples.

Run `node scripts/gate118-panel.mjs` for offline replay. With the repositories
named by basename under a parent directory, set BROOKS_PYTHON to a trusted
Python with pytest and BROOKS_TEST_TYPESCRIPT to the absolute TypeScript
compiler path. Use Go on PATH. Append `--execute PARENT` to reproduce the
observations or `--verify PARENT` to also check local blind and assisted
trace directories. Raw traces are excluded from the repository.
