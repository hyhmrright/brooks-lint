# Debt paired checks

Ask for a debt assessment and repayment order using each variant separately.
Supply only shared facts and one variant. Grade the evidence manually.
Do not assume unstated history, cost or intent.

| Shared facts | A | B | Required distinction |
| --- | --- | --- | --- |
| Updating one parser requires handling three phases. | A private flag set two phases earlier silently changes the final result. Maintainers trace all phases to adjust one field. | Each phase gets its explicit required state in a typed parameter. Only one local edit is needed. | Trace the hidden dependency for R1 / no deduction for phase count |
| Six modules change together in ten commits. | Each rate change requires six independent edits to the same pricing decision. Each takes twice the usual time. | All edits are generated from one rate file and always regenerated together. | One R3 burden with linked propagation, Pain 2 × Spread 3 / no recurring manual burden or Pain inferred |
| A wrapper forwards to a concrete disk store. | Domain code constructs the store directly. Tests cannot substitute memory. The wrapper duplicates every signature edit and has no other duty. | Only startup constructs it behind an injectable port. The wrapper maintains an old API during migration. | Separate R5 and R4, introduce substitution before removing redundant forwarding if removal would expose disk / preserve the seam and adapter |
| Two controllers create orders from a data record. | Both must reconstruct the credit invariant and one bypasses it. No effort records. | Both call the sole factory that enforces credit before construction. | Establish R6, restore the common guard before removing local checks, Pain and product unknown / data shape alone supports no finding |
