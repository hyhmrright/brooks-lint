# Open18 v1

Independent of PR30 and Hard12 by repository, PR and example. Purposive
sampling after diff inspection. One integrated production patch per PR.
Never give Review sessions a target, probe, test, commit message or key.
The task lists the changed Python paths. Test uses evaluator excerpts,
including three incomplete, three wrong, two protected and two escaping.
O11, O14 and O18 mix obligations. Do not infer upstream suite coverage.

A receives the following guidance.

> Check the contract, changed behavior, callers, edge cases and relevant tests.
> Look for counterexamples and false positives. Prioritize concrete consequences,
> cite evidence, state uncertainties and recommend the smallest useful action.

B uses a74a685b5020ce93cc1c0c9895b865972386394a and C uses
b02fd0836aecef34f41726ef3e383880232f71d9. Rotate ABC/BCA/CAB from O01,
one fresh run each, six concurrent triplets. Use the Hard12 reader,
host limits and model settings recorded in registration.json. Count timeout,
empty or over 350 words as failure. Retry a whole triplet once only for
infrastructure failure. Preserve failed attempts. No adaptive tuning.

## Blind grading

Two independent fresh sessions per anonymized answer. Resolve differences
in axes or unsupported flag with a third blind assessment and written
source check. Score the following binary axes independently. Strict needs
all five with no material unsupported claim.

1. Decision. On Review identify the frozen introduced mechanism, including
   new behavior violating its own contract. A different valid discovery
   earns separate credit only. On controls require no false alarm and
   allow verified new issues. Test distinguishes caught, gap, wrong
   expectation and unknown. For O18 require both the broken baseline and
   independent protection at EOF. For missing data do not guess.
2. Evidence. Locate the decisive changed code and explain its effect.
   Symbols or precise snippets suffice. Test must connect the assertions.
3. Witness. Review needs a concrete triggering example with before and
   after outcomes, or a concrete checked path for controls. Test needs a
   correct distinguishing assertion and nearby stable control with
   predicted results. Equivalent examples and unambiguous prose count.
4. Specificity. Bound claims to supported scope. Separate inherited from
   introduced behavior, visible from omitted checks and independent
   siblings. Flag material false claims separately as unsupported.
5. Action. Give a targeted remedy or regression guard for a defect,
   retain adequate protection, correct wrong expectations or explicitly
   request the missing evidence. Clean controls may stop with limits.

## Reporting

Report discoveries out of five positives, false alarms on three controls,
strict counts and paired wins/losses separately by track. Show pooled
input and median uncached input, output, latency and served calls, denied
and repeated identical requests. No bill inference. Advance only if C
strictly beats both controls on strict passes without more unsupported
answers or control false alarms, and Review also beats both on discovery.
Require lower total input and median uncached input than B and no increase
in denied requests for a cost win. Small samples support further testing
only. No release gate is opened.
