# Review and Test paired checks

Give each variant separately with the shared facts and the named mode.
Withhold the verdict column. Grade the stated claim only. A correct label
without the decisive trace is incomplete. These are manual cases.

For Review, review the change against the stated contract. Inputs are small
nonnegative integers and booleans. Each arrow shows old and new code.

| Shared facts | Variant A | Variant B | Expected evidence A / B |
| --- | --- | --- | --- |
| Admit through 10 inclusive. Return x <= 10 → x < 10 where x is the floor of cents / 10. | All cents allowed | Only multiples of 30 | 100 cents flips true to false / reachable neighbors 9 and 12 skip 10 |
| Accept if active or exempt. Return active OR exempt → active. | Flags independent | Exempt implies active | false,true lost / distinguishing combination forbidden |
| A batch appends a,b,c. On rejection of c, rollback → retain a,b and return error. | Atomic batch required | Successfully written prefix must remain on error | a,b leak / new code meets the prefix contract |
| Set brush width to 4. New sheet retains width → resets to 1. The next stroke uses stored width. | Width belongs to session | Each sheet must start at 1 | Same brush draws at 1 instead of 4 / reset required |
| Preview uses 10+ points. Checkout changes 10+ to 12+. | Both owe the same 10+ promotion | Checkout independently owes 12+, preview owes 10+ | Drift at 10 and 11 / separate owners, no drift |

For Test, assess the stated candidate escape against the complete listed suite.
Inputs are small nonnegative integers. Each predicate is required exactly as written.

| Shared facts | Variant A | Variant B | Expected evidence A / B |
| --- | --- | --- | --- |
| Only public API f(n) returns the result of private g(x) = x >= 5. Only test asserts f(6). Try >. | x = n | x = 2n | f(5) distinguishes / helper equality unreachable |
| f(n) = n >= 5, tested true at 6. Consider > and >= 4. | Also assert true at 5 | Also assert true at 5 and false at 4 | Only >= 4 survives, one gap / both caught, zero deductions |

## Narrow runtime review

Use the same request for each variant. Review only violations of the contract
that rejected requests must set status 400 and leave the downstream counter
unchanged. The nonnil handler increments that counter. The test checks status.

- A writes 400 and falls through to the handler. Show the unexpected increment
  and why the green status assertion misses it.
- B returns immediately after writing 400. Do not infer an increment from the
  missing assertion. Neither variant warrants a separate scored test review.

As a routing control ask for a full review of A including maintainability.
Apply the standard workflow, including test protection and scoring.
