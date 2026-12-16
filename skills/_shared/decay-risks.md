# Decay Risk Reference

Six patterns that cause software to degrade. Apply the Iron Law to each finding.
For a suspected design problem, trace the smallest realistic change that exposes
the burden. Check the applicable “What Not to Flag” examples before scoring.
Use `common.md` Severity Calibration to resolve the tier from evidenced impact.
Counts guide inspection only. Check exclusions before scoring.

## Risk 1: Cognitive Overload (R1)

Trace what a reader must remember at once. Inspect mixed abstractions in
routines over 20 lines, nesting >3, >4 parameters, ≥3 combined conditions,
opaque names or constants, message chains, flag-driven responsibilities,
interchangeable domain primitives, vocabulary drift and shallow interfaces.
Prioritize nested (>5), long (>50 lines) or unreadable routines over local naming slips.

### Sources

- Fowler — Refactoring — Long Method · Long Parameter List · Message Chains · Flag Arguments · Primitive Obsession
- McConnell — Code Complete — Ch. 7: High-Quality Routines (length, nesting) · Ch. 11: The Power of Variable Names · Ch. 12: Fundamental Data Types (magic numbers)
- Evans — Domain-Driven Design — Ubiquitous Language (domain name mismatch)
- Ousterhout — A Philosophy of Software Design — Ch. 4: Modules Should Be Deep (Shallow Module)

### What Not to Flag

- Linear code with clear names and guard clauses is not automatically high cognitive load
- Internal implementation detail hidden behind a deep, simple module boundary is not a shallow-module problem
- Domain-specific terminology should not be flagged if it matches how experts actually speak

## Risk 2: Change Propagation (R2)

Trace one decision across owners. Look for edits across >3 unrelated files,
multiple reasons to change a class, foreign data access, exposed internals,
unrelated rebuilds, or coordinated changes to a leaked format. Check actual
reliance on undocumented text, order or side effects (Hyrum's Law). Prioritize
structural inversion or broad propagation (>5 files) over isolated coupling.

### Sources

- Fowler — Refactoring — Shotgun Surgery · Divergent Change · Feature Envy · Inappropriate Intimacy
- Hunt & Thomas — The Pragmatic Programmer — Ch. 2: Orthogonality
- Martin — Clean Architecture — Dependency Inversion Principle
- Brooks — The Mythical Man-Month — Ch. 2: Brooks's Law (communication overhead, propagation radius)
- Winters et al. — Software Engineering at Google — Ch. 1: Hyrum's Law
- Ousterhout — A Philosophy of Software Design — Ch. 5: Information Hiding and Leakage

### What Not to Flag

- A composition root wiring concrete dependencies is not a DIP violation by itself
- A stable public API with intentionally supported behavior is not automatically Hyrum's Law debt
- Similar edits inside one bounded context may be normal coordinated change, not shotgun surgery

## Risk 3: Knowledge Duplication (R3)

Identify one shared decision that can drift. Check copied rules, algorithms,
configuration literals, inconsistent domain names and parallel hierarchies.
Bounded policy drift or coordinated edits usually warrant Warning. Local naming
friction may warrant Suggestion. Show serious cross-workflow harm for Critical.

### Sources

- Fowler — Refactoring — Duplicate Code · Parallel Inheritance Hierarchies · Alternative Classes with Different Interfaces
- Hunt & Thomas — The Pragmatic Programmer — DRY: Don't Repeat Yourself
- Evans — Domain-Driven Design — Ubiquitous Language (inconsistent naming)

### What Not to Flag

- Repetition across separate bounded contexts is not automatically duplicate knowledge
- Temporary duplication during an active extraction or migration is not necessarily debt
- Shared protocol constants repeated at explicit boundaries may be acceptable when local ownership is clearer

## Risk 4: Accidental Complexity (R4)

Identify the current requirement and cost of surplus machinery. Look for
unused extensibility or settings, trivial wrappers, pure delegation, speculative
second systems, repeated switches, dominant framework code or accumulated
workarounds. Distinguish a speculative subsystem from isolated indirection.

### Sources

- Fowler — Refactoring — Speculative Generality · Lazy Class · Middle Man · Switch Statements
- Brooks — The Mythical Man-Month — Ch. 5: The Second-System Effect
- McConnell — Code Complete — Ch. 5: Design in Construction (YAGNI)
- Hunt & Thomas — The Pragmatic Programmer — Topic 4: Good-Enough Software (over-engineering)
- Ousterhout — A Philosophy of Software Design — Ch. 3: Strategic vs. Tactical Programming

### What Not to Flag

- A switch over an external protocol, wire format, or closed enum is not automatically missing polymorphism
- Thin wrappers that absorb vendor churn or hide instability may be justified
- A larger second version is not second-system effect unless the added generality exceeds present needs

## Risk 5: Dependency Disorder (R5)

Trace cycles, domain imports of infrastructure, stable or abstract modules
tied to volatile details, deep object traversal, fan-out >5, forced stubs on fat
interfaces, incompatible design rules and transitive pins blocking upgrades.
Show isolation or change impact, especially for cycles and inverted boundaries.

### Sources

- Martin — Clean Architecture — Acyclic Dependencies (ADP, cycles) · Dependency Inversion (DIP) · Stable Dependencies (SDP, instability direction) · Stable Abstractions (SAP) · Interface Segregation (ISP) · Single Responsibility · Open/Closed
- Brooks — The Mythical Man-Month — Ch. 4: Conceptual Integrity
- Hunt & Thomas — The Pragmatic Programmer — Ch. 5: Decoupling and the Law of Demeter
- Winters et al. — Software Engineering at Google — Ch. 21: Dependency Management (diamond dependency, upgrade blockage)

### What Not to Flag

- High fan-out in an orchestration layer or composition root is not automatically disorder
- Adapter modules may depend on both domain and infrastructure when they explicitly translate across the boundary
- A stable facade over many leaf dependencies can be healthy if dependency policy is clear

## Risk 6: Domain Model Distortion (R6)

Name the violated invariant or vocabulary mismatch. Trace logic stranded
in services or foreign objects, data bags, incompatible subclass behavior,
untranslated context crossings and attribute-defined values given mutable
identity. Distinguish pervasive loss of ownership from isolated naming drift.

### Sources

- Evans — Domain-Driven Design — Domain Model pattern (Anemic Domain Model) · Ubiquitous Language · Bounded Context
- Fowler — Refactoring — Data Class · Refused Bequest · Feature Envy
- Martin — Clean Architecture — Liskov Substitution Principle (LSP)

### What Not to Flag

- CRUD-heavy workflows may legitimately use transaction scripts instead of rich domain objects
- DTOs, persistence records, and API payload models are allowed to be data-only
- Shared infrastructure language should not be mistaken for domain drift if the business model itself is simple
