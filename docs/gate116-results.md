# Small spreads still conceal different findings

**Hold scoring unchanged.** No project passed the [frozen protocol](gate116-protocol.md).
The pre-collection tree was `f5f1a2e0704912399e90e1785132f235ae95b436`
(commit `5bff91b`). The final panel output matched a replay with that ledger
byte for byte. All 18 isolated sessions had distinct traces and correct
score arithmetic. These are three scoped functions, one model, three runs
per arm and a finite hidden catalog. They cannot establish population rates.

| Project | Raw control | Raw checklist | Classes available | Union control → checklist | Stable control → checklist | Pending findings per arm |
| --- | --- | --- | ---: | --- | --- | ---: |
| jinzhu/now | 80/80/80 | 80/80/80 | 8 | 2 → 2 | 2 → 2 | 6 |
| python-hyper/hyperframe | 80/80/85 | 80/85/85 | 2 | 1 → 1 | 1 → 0 | 8 |
| TanStack/table | 85/80/85 | 85/80/85 | 4 | 0 → 0 | 0 → 0 | 10 |

The scoped tests caught 16 of 31 substitutions. One was unchanged on the
grid and 14 survived with distinct deltas. Each arm reached three of these
14 classes at least once. The Python checklist lost the invalid-add class
in round two and recovered it in round three. Replaying prior evidence
kept it available but gave no direct credit for the missed round.

Both arms had 24 unresolved findings and zero catalog rejections. Every
review had unresolved evidence, so all experimental direct scores were
withheld. All projects had raw score ties with different identities, which
include unresolved text. A tie alone cannot establish semantic disagreement.
In particular the TypeScript reports proposed edits outside the hidden
catalog. Zero matches cannot establish that all those diagnoses were wrong.
The data do not support a claim of unchanged false-positive rates.

## Separate development checks

- Replaying the previous panel with restricted spacing matches resolved two
  Go control findings. Native calls omitting rtl resolved two TypeScript
  checklist findings. Two caught substitutions each changed 36 of 72 omitted
  calls and zero corresponding explicit-false calls. The expanded domain
  receives a separate identity. No original report or grade was rewritten.
- After collection, six additional trusted Go edits tested both bounds.
  On the grid, strict before-or-after and negated equality produced identical
  deltas per bound. Tautologies remained distinct. The control's experimental
  scores were 90/90/90 but its first class set differed from the next two.
  Two checklist edits replacing a comparison with true failed compilation
  due to unused locals. They remain pending in this supplement. They are
  invalid witnesses, insufficient to disprove the underlying coverage gap.

Run `node scripts/gate116-panel.mjs` offline. With pinned repositories under
a common parent by basename, Go, an isolated pytest-capable BROOKS_PYTHON
and a trusted absolute BROOKS_TEST_TYPESCRIPT compiler path, add
`--execute PARENT` to reproduce native observations. Use `--verify PARENT`
with private blind and assisted trace folders to check both. The interval
and replay scripts accept an optional positional parent for native
verification of the new and previous repositories respectively. The two
unused-variable compiler diagnostics are expected negative controls.
