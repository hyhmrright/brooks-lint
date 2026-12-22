# Architecture Audit Guide — Mode 2

**Purpose:** Diagnose module-level decay. Every finding follows the Iron Law:
Symptom → Source → Consequence → Remedy. Use `common.md` for severity, scoring and
report format and the shared risk definitions for source attribution.

For a monorepo, start with deployable services/libraries and their ownership;
inspect internal packages only within the requested boundary.

## Analysis Process

### Step 0: Gather Codebase Context

Establish the supplied boundary, module responsibilities and available inventory.
Read manifests, entry/composition points, relevant imports and exported interfaces
until the important dependency paths are supported. A directory tree alone does
not establish dependency edges. If sampling is needed, state what was inspected;
do not infer unseen wiring, production reach or team ownership.

Use the declared boundary for a local audit. Missing deployment context limits
exposure claims, not a demonstrated source-level violation. Separate unknown facts
that would reverse the diagnosis from unrelated missing project information.

### Step 1: Draw the Module Dependency Graph (Mermaid)

Draw only evidenced nodes/edges before assigning findings. Nodes are modules or
services; use files as nodes only when they are the supplied module boundary.
Solid arrows point from the depending module to its dependency. Distinguish import
edges from runtime calls/injection, and label unresolved bindings rather than
silently choosing one. Keep import, runtime-call and ownership relations distinct:
a return callback can close a call path without creating an import cycle, and a
composition root can supply an adapter without reversing source ownership. A cycle
claim needs a closed path of the claimed edge kind, with references for each edge.
Require one build and phase per cycle. Separate type-only edges from runtime.
Collapse unrelated nodes (aim for 50). Expand disputed edges and disclose sampling.

Use `graph TD` (or `LR` for pipelines). Mark a confirmed cycle with a labeled dotted
edge. Add colors only after **all** checks: Critical red `#ff6b6b`, Warning yellow
`#ffd43b`, and assessed nodes with no findings or only Suggestions green `#51cf66`.
Leave unassessed nodes explicitly labeled; green is not proof of unseen safety.

### Step 2: Scan for Dependency Disorder

Inspect cycles, unstable dependencies, high fan-out and violated layer boundaries.
For each retained finding, provide a small **edge-and-change witness**:

- cite the depending module's responsibility, the depended-on module and the rule
  governing their relationship;
- trace the active composition/binding, or explicitly limit the claim to source;
- name a concrete policy/adapter change or substitution that crosses this boundary
  and the observable or maintenance consequence;
- specify where an interface/value should be owned, who supplies its implementation,
  and compare forced edits before/after, including adapter upkeep and required effects.

For a claimed upgrade blocker, change one provider behavior or version.
Trace consumers forced to move together through actual bindings, including
callbacks and configuration. Try a compatible adapter or staged rollout.
Identify the first consumer still blocked and why. A common release train,
fan-out or composition-root wiring alone proves no forced coordination.
Score explicit source violations locally. If ownership or runtime binding
decides the verdict and remains unknown, keep both interpretations unscored.

### Step 3: Scan for Domain Model Distortion

Compare names and invariant ownership with the domain vocabulary. Inspect logic
crossing bounded contexts, external models leaking into local decisions and data
records whose required invariants have no owner. Show the affected decision;
a services folder, data-only type or absent anti-corruption layer is not sufficient.

### Step 4: Scan for Remaining Four Risks

Use the same evidenced consequence and scoped-remedy discipline:

- **Knowledge Duplication:** show one shared decision and a coordinated change
  that can diverge. Independent policies with similar code are not shared knowledge.
- **Accidental Complexity:** identify a layer's cost and a simpler design that
  preserves its actual obligations; do not assume every small adapter is useless.
- **Change Propagation:** trace the modules that must change for one concrete
  requirement; distinguish necessary feature breadth from misplaced ownership.
- **Cognitive Overload:** identify ambiguous responsibilities or navigation burden
  that obstruct a specific change, rather than inferring difficulty from names alone.

### Step 5: Testability Seam Assessment

A seam permits substituting behavior without editing the subject (Feathers,
*Working Effectively with Legacy Code*, Ch. 4: The Seam Model). Trace the actual
replacement path at database, filesystem and network boundaries.

For an isolated check, vary the supplied collaborator and follow the next
public call. A captured original or a later lookup can bypass the seam.
Name the blocked observation and the smallest usable binding point. A real
integration check may require the concrete service. Preserve that coverage
and score only demonstrated isolation costs. No interface is required.

### Step 6: Conway's Law Check

Check team/module alignment only when ownership is known. Retain a mismatch only
with recurring coordination burden or another demonstrated consequence. Similar
team directories or multiple modules owned by one team are not evidence of such a
problem. A bounded recurring burden normally warrants Warning; Critical requires
serious impact and relevant exposure under `common.md`. Otherwise state the missing
context without inventing a team structure.

### Step 7: Verify a Proposed First Refactoring Step

Use this step when the user asks for a concrete refactoring step or the audit
proposes one. Apply it only to the boundary the step would move.

For each proposed boundary check, distinguish three facts. Did the caller
visit the intended implementation? Did that invocation trigger the disputed
condition? Did the public observation distinguish the outcomes? For example,
a retry counter proves a second call, but a fallback returning the same value
can mask which result was used. Use distinct permitted results or a required
event. Leave the distinction unverified if the observation cannot separate
the paths. Label predictions separately from executed checks.

**Test the next use after a lifecycle transition.** When the affected
code or contract preserves a setting or hook, include a regression that
configures it once with a distinguishable nondefault value. After the
transition returns, leave the binding untouched. On the same instance,
drive the next public operation that depends on it. Assert a fresh
result or callback event that would be missing or different if the
transition silently discarded the binding.

1. Start from the relevant entry points. Follow registrations, factories, injected
   values and deferred callbacks to the implementation actually selected, and cite
   the code or configuration that selects it. When a factory or configurable
   class can supply a subclass or alternate instance, trace construction to the
   runtime receiver. Trace back from a shared receiver or seam to other public
   entry points in scope. Follow callers and re-exports as well as routes
   selected by factories, configuration, or registration where evidenced. Note
   where routes converge and where construction or dispatch differs. Use
   supported extension points, existing subclasses, or tests to identify
   overridable methods the affected routes depend on. Record unresolved choices
   and distinguish changed callers, callers preserved by an existing contract,
   and deferred callers.
2. Trace the lifecycle of the objects whose ownership or binding will change.
   Identify who creates, retains and releases them, when bindings change, and
   which caller runs in each relevant context. Include strong references,
   teardown and fallback behavior where they can change the cut. If an object
   can be registered again, rebound or replaced under different options, trace
   which binding and retention policy subsequent callers and cleanup observe.
   If the affected path changes state reads, writes, rebinding or release, or
   changes how extension results are assembled, trace the actual values each
   affected extension point receives and returns. Check whether an accessor,
   setter or callback can replace the value and which value later callers see.
   Verify whether downstream code or the supported contract relies on object
   identity, shared mutations, result type or behavior during assembly.
   Treat an unresolved binding that could reverse the recommendation as a
   condition on the step.
3. Choose the smallest independently mergeable step that advances the stated
   refactoring goal and preserves those obligations. Name an existing import,
   call or ownership edge on the target path and show where the production
   change moves, removes or isolates it. Defer adjacent optimizations and cleanups.
   If only characterization is safe and the request permits it, name the edge the
   follow-up will change and the caller-visible behavior the test protects.
   For every constraint that affects the cut, cite the evidence and an existing
   executable test or give a minimal runnable check. Use the real entry point
   or binding where the constraint depends on runtime behavior.
   Exercise each distinct construction or dispatch contract that affects the
   cut through its normal public entry. One regression can cover multiple
   routes when the trace shows that they converge before the affected behavior
   and share its contract. If the cut affects a lifecycle transition, drive the
   relevant sequence on the same object through normal entry points. For
   rebinding, use distinct options or bindings so the change is observable.
   Assert what callers observe after the transition,
   including after release when retention matters.
   For a route that must preserve an override, configure a representative
   subclass or custom instance through the existing construction path. Drive
   the normal entry point and assert it reaches the override, including call
   order or count when the contract depends on it. A direct call to the
   override only checks that method in isolation.
   When the cut affects what an extension observes or returns, install a
   representative extension through the supported hook or configuration and
   drive it through the normal public entry at the affected phase. Assert the
   relevant value, identity, state, result type or behavior at the boundary
   where the caller depends on it.
   When two execution paths could be confused, name the expected path and
   the plausible wrong one. Choose inputs that make their observable results
   differ and assert the expected result through the public entry point.
   For precedence, make both choices eligible and exclude any earlier choice
   that would mask their order. For reused state, exercise the affected path
   on the same instance immediately before and after the transition. Check
   that no intervening operation resets the state or selects a fresh path.
   Check the dependency contract even when the public API reports only
   success or failure. If a dependency can return a result with an error,
   inject a controllable implementation or scripted fake and drive the
   public entry point. List each error identity the contract treats
   specially and choose a representative ordinary error. Exercise each
   with complete and incomplete results wherever permitted, even if
   completion masks differences between errors. Make the test fail
   unless the affected dependency call actually returned the intended
   data and error together. Identify the call by its role or request,
   including a nested follow-up read when that is where the decision
   occurs. Assert the recorded data, completion condition and error
   identity for that call, then trace both values through each adapter.
   Assert the exact result and error the caller should receive, including
   any error transformation or suppression required by the contract.
   For stateful updates, use a successful public call to establish
   relevant nondefault state, including any discriminator that selects
   the affected path. On that instance, use the same entry point and
   input shape for a distinct update that is rejected or fails. Assert
   the required state and any discriminator immediately before that
   call. Assert a specific error or observable event that confirms the
   call reached the intended failure.
   After each call returns, read the state through the public API and assert
   which values and discriminators persist under the contract. Do not
   infer rollback from the error.
   If the check would pass on either path, revise it or report the distinction
   as unverified.
   State the setup, command and observable result expected on the baseline and
   candidate, including what would fail if the obligation were broken. When
   practical, deliberately break the decisive behavior in a disposable copy and
   verify that the same check passes without the break and fails with it at the
   expected assertion.
   In new regressions that exercise retries, polling, or asynchronous waits,
   bound fixture attempts and waits where a broken path could loop or hang.
   Configure the fixture to surface the intended assertion or underlying error
   promptly. If reaching a deadline is the expected behavior, assert that
   outcome explicitly.
4. For a delivered patch or test file, apply the exact candidate to the intended
   baseline in an authorized workspace or disposable checkout, including any new
   regression tests. Check the actual diff against the named target edge before
   handoff. Find existing static checks in the project's configuration,
   scripts, or CI. When the environment and scope permit, run the relevant
   regressions and project-declared static checks for the changed source and test
   files, such as type checking or linting. Use the project's configuration and
   pinned tool versions when specified. If a failure may predate the patch,
   compare against the baseline with the same check. Fix introduced failures,
   including syntax errors, collection errors, and static diagnostics, then rerun
   the affected regression and static checks on the exact version you will hand off.
5. If unavailable tooling or dependencies block any of these checks, verify patch
   applicability and use an available compiler or parser to check changed source
   and test files without executing them. Fix syntax errors and repeat the check.
   Report commands and observed results separately from predictions. Name each
   regression, static check, or syntax check that remains unverified and why.
   Make the merge recommendation conditional on outstanding decisive checks.

## Output

Use the Report Template from `../_shared/common.md`, Mode: Architecture Audit.
Place the Mermaid graph first under "Module Dependency Graph", then findings.
Reference graph nodes and concrete edges in each finding; apply colors after
Steps 2–6. When Step 7 applies, include the first step, its caller impact, and its
regression checks with their status. Include only supported local conclusions and
decisive unknowns, not a mandatory recommendation for every scanned risk.
