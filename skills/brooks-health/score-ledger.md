# Dashboard score ledger

## Input

Apply common.md configuration first. Use the resolved preset and all dimensions.

```json
{
  "strictness": "balanced",
  "hasDiff": true,
  "dimensions": {
    "pr": {"status": "assessed", "findings": [{"id": "P1", "risk": "R1", "severity": "warning"}]},
    "architecture": {"status": "assessed", "findings": []},
    "debt": {"status": "assessed", "findings": []},
    "test": {"status": "assessed", "findings": []}
  }
}
```

Use boolean hasDiff. For no diff replace pr with
`{"status":"skipped","reason":"No diff"}`. For blocked dimensions use
`{"status":"unassessed","reason":"Missing assertions"}`. Only completed
empty assessments get []. Use unique IDs matching `[A-Za-z0-9][A-Za-z0-9._-]*`,
R1–R6, T1–T6 or configured C<number>, and lowercase critical, warning or
suggestion. Only for confirmed unresolved production failures add root
`"openProductionDefect":true`. Omit for fixed, unknown or coverage alone.
Keep the warning before scores even in text fallback. No extra fields. Correct errors from evidence without truncating.

Only for adjudicated capped input lacking codes set root
`"suppliedCappedLedger":true`. Use positional IDs and omit missing risk.
Disclose uncheckable Debt caps. Enforce known caps. Never invent diagnoses.

Save one ledger and score-free draft with exactly one placeholder as shown
in the template. Avoid score restatements including unrelated /100 ratios.
The tool checks arithmetic and formatting. Reconcile evidence separately.

## Delivery

Save inputs, report and receipt. Distinguish unavailable, prohibited,
failed and verified. Use scripts/deliver-dashboard.mjs when available.
Host adapters can call assembleDelivery and verifyDelivery. Check final bytes
including newline. Recheck after edits. Disclose transport limits.
For file or JSON delivery also read File commands.

## Node or host

From this skill use scripts/score-dashboard.mjs exports
`finalizeDashboard(ledger, draft)` then `verifyDashboard(ledger, report)`
or equivalent host tool taking `{ledger, draft}` and returning report and
receipt. A host call requires no shell. Retain its actual result.

## File commands

Use fresh paths. Keep rejected artifacts. Save the JSON receipt binding
the parsed ledger and exact final bytes. Run both commands on the same ledger.

```sh
node /absolute/path/to/brooks-health/scripts/score-dashboard.mjs finalize /tmp/health-ledger.json /tmp/health-draft.md /tmp/health-final.md
node /absolute/path/to/brooks-health/scripts/score-dashboard.mjs check-report /tmp/health-ledger.json /tmp/health-final.md
```

Use `scripts/deliver-dashboard.mjs` with the saved ledger, final artifact and
finalizer/check-report JSON receipt. It rejects a changed ledger, stale report,
omitted terminal newline, additional prose or any other byte difference:

```sh
node /absolute/path/to/brooks-health/scripts/deliver-dashboard.mjs check /tmp/health-ledger.json /tmp/health-final.md /tmp/health-receipt.json /tmp/health-delivered.md
```

For an explicitly requested JSON artifact, prepare its other allowed fields in
an object **without** `report`, then assemble directly from the checked artifact:

```sh
node /absolute/path/to/brooks-health/scripts/deliver-dashboard.mjs assemble /tmp/health-ledger.json /tmp/health-final.md /tmp/health-receipt.json /tmp/other-fields.json /tmp/health-output.json
```

Check the full JSON schema separately. Deliver the assembled artifact directly.

## Text-only fallback

When execution is unavailable or prohibited, use the same ledger and output
order without claiming the helper ran:

1. Finish the per-dimension deductions and scores before composing the report.
2. Compute the integer products, their sum `N`, and the retained-weight sum `D`
   (100 with PR, 75 without it). Keep `N/D` exact.
3. Apply `floor((2*N + D)/(2*D))` once. Check products and their sum in reverse;
   the result must lie within the assessed dimension scores.
4. Fill one final `Composite Score:` line from that result. Show the dimension
   ledger and exact `N/D` below it, with no repeated rounded total elsewhere.
   When any required dimension is unassessed, use `Composite unavailable` instead
   and omit the weighted calculation. Explain the missing assessment.

If the calculation cannot be verified, state that scores are unverified and
omit the numeric composite. A text-only benchmark evaluates this fallback, not
helper execution. Offline helper tests cannot establish model adherence.
