# Architecture Audit Guide — Mode 2

Apply the Iron Law and common report rules. In monorepos start at deployable
services and libraries. Respect requested package boundaries.

### Step 0: Gather Codebase Context

Establish scope, sampling, inventory and responsibilities from manifests, entry
points, composition, imports and public interfaces. Avoid inferring wiring or
ownership from directories. Missing deployment context limits exposure claims,
without cancelling demonstrated local violations.

### Step 1: Draw the Module Dependency Graph (Mermaid)

Use supported modules/services as nodes, files only for file-level boundaries.
Group layers and collapse large graphs to about 50 nodes, noting omissions.
Use `graph TD` (LR for pipelines), solid arrows toward dependencies. Distinguish
imports, calls, injected bindings and ownership. Label unresolved bindings.
A callback need not create an import cycle. Cite each edge closing a cycle of
the claimed kind and mark it with a labeled dotted edge.

After all checks color Critical red `#ff6b6b`, Warning yellow `#ffd43b`, assessed
clean or Suggestion-only nodes green `#51cf66`. Explicitly label unassessed nodes.

### Step 2: Scan for Dependency Disorder

For cycles, unstable dependencies and layering violations, cite responsibilities,
governing rule and precise edge. Trace the active binding or limit the claim to
source. Show a concrete substitution or policy change crossing the boundary and
its consequence. Name interface/value owner, implementation supplier and edges
changed by the smallest remedy preserving required effects.

Distinguish domain coupling from a composition root injecting an adapter.
High fan-out, suggestive names or missing layering documents alone prove nothing.
If responsibility or binding reverses the verdict, give both readings unscored.

### Step 3: Domain Model Distortion

Check names, invariant owners and external models crossing contexts. Show an
affected decision before criticizing services, data records or missing adapters.

### Step 4: Remaining Risks

Trace shared decisions vulnerable to divergence (R3), costly layers removable
without losing obligations (R4), avoidable coordinated edits (R2) and navigation
or ownership ambiguity obstructing a specific change (R1).

### Step 5: Testability Seam Assessment

Trace substitution without editing the subject at database, network and filesystem
boundaries (Feathers, *Working Effectively with Legacy Code*, Ch. 4). Show a
blocked required isolated check and minimal injection/configuration remedy.
Respect existing seams, valid composition roots and intentional integration.

### Step 6: Conway's Law Check

Use known ownership only. Show recurring coordination burden (normally Warning)
or another consequence. Critical needs serious impact and relevant exposure.
Identify decisive unknowns without guessing team structure.

### Step 7: Verify a Proposed First Refactoring Step

Only for a requested or proposed first step. Limit verification to affected boundaries.

1. Trace entry points, callers, re-exports, injected values, registrations, factories
   and callbacks to the selected runtime receiver. Cite selection and extension
   evidence. Trace back to other public routes. Separate changed, preserved and
   deferred callers, distinct dispatch contracts and converging paths.
2. Trace creation, retention (including strong references), replacement, release,
   fallback and cleanup across contexts. Track values through getters, setters,
   callbacks and extension assembly. Check identity, shared mutations, result type
   and behavior relied on downstream. Condition the step on decisive unknowns.
3. Name the smallest independently mergeable production change moving, removing
   or isolating a specific edge toward the stated goal. Defer unrelated cleanup.
   If only characterization is safe and allowed, name the future edge and behavior
   protected. For each constraint cite evidence and an executable test or supply
   a minimal runnable check. Cover every distinct construction or dispatch contract
   through its public entry. Share checks only for proven convergence before the
   affected behavior under one contract.

   Use the relevant discriminators below. State setup, command, expected baseline
   and candidate outcomes and the assertion broken by a violation. When practical
   confirm that failure by deliberate mutation in a disposable copy. Mark checks
   passing on competing paths unverified unless improved.

   - Lifecycle — configure a distinctive nondefault setting or hook once. On the
     same instance exercise the path immediately before and after transition,
     without resetting or rebinding. Assert a fresh dependent result or callback
     after return. For replacement use distinct options and check observed binding,
     retention and cleanup including after release.
   - Dispatch — install an actual supported subclass, custom instance or extension
     via normal configuration. Assert the public call reaches the override, with
     required order/count, phase, values, identity, state and result semantics.
     For precedence make both paths eligible with distinguishable outcomes and
     exclude earlier masking choices.
   - Partial results — even for boolean APIs script the real dependency seam for
     each special error and one ordinary error crossed with complete and incomplete
     results wherever permitted. Assert the intended request (including nested
     reads) returned the recorded data, completion and error identity together.
     Trace both through each adapter. Assert exact caller results, transformations
     and suppression even where completion masks error differences.
   - Stateful failure — establish nondefault state by successful public update.
     On that instance reject a distinct update of the same shape via the same
     entry. Assert state and path discriminator immediately before failure and via
     public reads after each return. Verify the specific error or event proving
     the intended path. Never infer rollback from failure.
   - Bound retry, polling and async fixture attempts and waits. Surface underlying
     errors promptly and explicitly assert any expected timeout.

4. For delivered patches/tests apply the exact candidate to its intended baseline
   in an authorized workspace or disposable checkout. Check the diff against the
   edge. Where permitted run regressions and project static checks for changed
   production and test files using configured tools and pinned versions. Compare
   possible preexisting failures on baseline. Fix introduced errors including
   collection and diagnostics, then rerun on the final version.
5. If blocked, verify applicability and parse or compile changed files without
   executing them. Correct syntax and recheck. Separate commands and observations
   from predictions. Identify each unverified check and blocker, conditioning
   merge on decisive outstanding checks.

## Output

Use the Report Template from `../_shared/common.md`, Mode: Architecture Audit.
Place the Mermaid graph first under "Module Dependency Graph", then findings.
Reference graph nodes and concrete edges in each finding; apply colors after
Steps 2–6 and any applicable Step 7 checks. When Step 7 applies, include the first step, its caller impact, and its
regression checks with their status. Include only supported local conclusions and
decisive unknowns, not a mandatory recommendation for every scanned risk.
