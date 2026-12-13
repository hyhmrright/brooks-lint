# Fixed T5 comparisons

Use this workflow when the user wants repeatable coverage measurements for a
specified inventory. Report the score as **T5 inventory score** with its scope
and digest. The full review still uses the standard report and Health Score.
Inventory agreement measures repeatability inside a declared set of changes.

1. Fix the source revision, selected tests, strictness and supported behaviors.
   Review the governing contract and independently correctable failures.
   For each candidate choose a distinguishing input. Run only reviewed changes
   in an authorized environment. Preserve raw evidence and verify a passing
   baseline, identical test selection and an actual assertion failure for each
   caught case. Exclude crashes and incomplete runs from scoring by stopping
   the comparison until the missing evidence is resolved.
2. Save the inventory and run the first command below to get its digest.
   Independently check the same cases at least three times in separate sessions.
   Give each checker the source, tests, edits and inputs, with stable IDs.
   Vary the order. Withhold measured outputs, labels and earlier votes. Bind
   each returned check to the original digest after verifying the input and
   trace. This workflow grants no permission to run code or start sessions.
3. Run the second command. Keep the rejected predictions and cite the catching
   assertions. A measured escape requires exact before and after strings,
   a supported diagnosis and agreement on grade. Different examples of one
   reviewed obligation count once. Reconcile reported errors before scoring.
   Keep new leads alongside the result and include them in a new inventory
   revision after review. Do not compare different inventory digests as if
   they measured the same scope.

```sh
node <skills-root>/brooks-test/scripts/score-inventory.mjs inventory.json
node <skills-root>/brooks-test/scripts/score-inventory.mjs inventory.json checks.json
```

## Input format

The inventory is a JSON object with `preset` and a nonempty `rows` array.
Resolve the preset from project configuration. The default is `balanced`.
Each row includes these fields.

| Fields | Meaning |
| --- | --- |
| `id`, `obligation`, `contract` | Unique example ID, shared obligation ID and its reviewed requirement, all strings |
| `source`, `testHash`, `mutationHash` | Source revision, SHA-256 of the selected test scope and SHA-256 of the changed source, in lowercase hex for both hashes |
| `patch`, `args` | Two literal strings for original and replacement, and an array of input values |
| `baselinePassed`, `baseline`, `changed` | Boolean true and two different exact output strings, including exception types when applicable |
| `outcome`, `assertion` | `covered` with the failing assertion location or `escape` without an assertion |

The checks file is an array of objects. Each has `inventoryHash`, a distinct
SHA-256 `trace` and a complete `rows` array. Each check row has its original
`id`, exact strings `before` and `after`, nonempty `evidence` and a `status`
of `covered`, `current`, `unresolved`, `critical`, `warning` or `suggestion`.

The scorer reads data only. It cannot authenticate caller-supplied hashes,
prove independence or verify contract interpretation. Verify the original
artifacts before relying on the result. A missing final score exits nonzero.
Even a zero range cannot settle different grades on different obligations.
