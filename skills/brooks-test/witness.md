# Replay T5 examples before publication

Use only the trusted installed skill copy. From this skill directory, pipe
one JSON object to `node scripts/check-witness.mjs` on stdin (64 KiB limit).
Use a quoted heredoc or a tool with literal stdin. Never interpolate source
into shell commands. No project code runs. This checks supplied calculations.
Independently verify the edit, legal inputs, expression translation, coverage
of every scoped assertion and independence of behaviors against source.

For example, a fee should be twice the quantity. The only test checks zero.

```json
{
  "rows": [{
    "id":"fee.multiplier",
    "tuple":[8,"2 * n","3 * n",[1],2,3],
    "before":["*",2,"$0"], "after":["*",3,"$0"],
    "controls":[[[0],0]]
  }],
  "previous":["fee.multiplier"],
  "report":[{"id":"fee.multiplier","severity":"warning","tuples":[[8,"2 * n","3 * n",[1],2,3]]}],
  "preset":"balanced","score":95
}
```

1. First run a real case with `rows` alone. For a read-only shell use
   `printf '%s' '<JSON>' | node <skill-dir>/scripts/check-witness.mjs`
   with literal shell quoting (escape embedded single quotes in JSON
   strings as `\u0027`). Empty rows are invalid. Each tuple gives line, unique original text,
   replacement, arguments, original and changed outputs. Translate the two
   implementations once per row. Every control is `[arguments,expected,caller]`.
   Caller defaults to the helper output `"$out"`. For an outer calculation
   use e.g. `["+",["div",["+",["bits","$0"],7],7],"$out"]`. Reference
   `"$out"` in expected only if the test itself calls the changed helper
   with those arguments. Each check shows original then changed
   `[actual,expected]`. A mismatch on the original requires retracing the
   assertion. Reject caught or unchanged edits. Recalculate wrong outputs.
2. Use one stable id per independent behavior. Rerun surviving rows with
   `previous` set to the earlier supported ids in the same scope. Investigate
   every loss. Keep refutations in the suite map. Never carry a charge from
   an earlier run without fresh evidence.
3. For final preflight supply the proposed score, preset and complete
   ordered report inventory. Copy each checked group's tuples in row order
   under one id. For other findings (including manually checked paths) pass
   only severity. Check those claims separately. Exit 1 reports issues,
   exit 2 invalid input. A score appears only for a consistent inventory.
   Compare the rendered report against it, removing stale examples and totals.
   This calculator cannot inspect prose or certify completeness.

When reporting literal edits, also supply `lines`, a JSON object mapping
one-based line numbers to complete original lines copied from numbered
source. Use one file per replay. With `lines`, pass each report tuple as
a **string** copied verbatim from inside the proposed code span. For the
example above add `"lines":{"8":"return 2 * n"}` and use
`"tuples":["[8,\"2 * n\",\"3 * n\",[1],2,3]"]`. This rejects hidden
prefixes, line mismatches and ambiguous replacements. Never reconstruct
the numbered lines from the examples themselves.

Expressions use safe integers, strings, booleans, positional arguments
`"$0"`, `"$1"`, etc. Wrap literal arrays as `["literal",["a","b"]]`.
Use prefix arrays with binary `+ - * div mod > < >= <= =` (truncation toward
zero, structural equality), lazy `["if",condition,yes,no]`, unary `bits`
(nonnegative bit length), `u16`, `u32`, `i32`, `length` (string code points),
`["stride",string,start,exclusiveStop,positiveStep]` (nonnegative indices),
`["split",string,separator]` (JS literal string separator), unary `slashes`
(JS `/\/+/`), `afterWord` (JS `/(?<=\w)\/+/`), `dropLeadingEmpty`
(remove one initial empty component), binary `slice` (array from index)
and `at` (array element). Never approximate an unsupported regex, overflow,
floating-point operation or property test with an easier assertion.
