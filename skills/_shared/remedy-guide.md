# Remedy Guide — Actionable Fix Mode

For diagnostic modes with `--fix` or requested fixes, deliver an actionable plan.
Preserve the current score and required artifacts such as Mermaid graphs. Leave
files unchanged and omit patches and replacement code. Full Sweep instead uses
`brooks-sweep/sweep-guide.md` for edit permissions, classification and reverts.

In each Remedy name the file and symbol, describe the precise refactoring
operation and explain why it addresses the cause. Append a fixability label.

| Tier | Criteria | Report label |
|------|---------|-------------|
| Quick fix | Single-file, mechanical: rename, extract constant, reorder imports | `[quick-fix]` |
| Guided fix | Requires a design choice: where to split, what interface shape | `[guided]` |
| Manual | Cross-module, needs domain knowledge or team discussion | `[manual]` |

Keep the severity in the bold title when appending the fixability label, as in
`**R1 — Long function in OrderService (Warning) [quick-fix]**`.

## Output Addition

Add a **Fix Summary** after the findings. For dashboards include it in the score-free draft before finalization.

| Finding | Tier | Target File | Action |
|---------|------|------------|--------|
| R1 — Long function | quick-fix | src/order.ts:45 | Extract `calculateTotal()` |
| R5 — Circular dep | manual | src/models/ ↔ src/services/ | Introduce interface boundary |
