# Codebase Onboarding Guide

**Purpose:** Produce a newcomer-friendly tour of the codebase. This is NOT a diagnostic
report — no Health Score, no Iron Law findings. Focus on explanation and orientation.

---

## Process

### Step 1: Map the Territory

- Read the entry points and module boundaries in scope (architecture-guide Step 0). Trace one typical request or command so the newcomer can follow it through real files.
- Output: a plain-language overview of what each top-level module does (one sentence each)
- Group into layers: "Things users interact with", "Business logic", "Infrastructure"

### Step 2: Draw the Dependency Map

Draw the same Mermaid dependency graph as architecture audit Step 1, but color nodes by
**recommended reading order** using a DISTINCT palette from the severity palette
(which uses red/yellow/green). This avoids confusing "red = danger" with "red = read last":

- 🔵 Blue (`#339af0`): start here — entry points, core domain
- 🟣 Purple (`#9775fa`): read next — supporting modules
- ⚪ Gray (`#ced4da`): read last — infrastructure, generated code, utilities

Add numbered labels: `CoreModule["1. CoreModule"]`

```
classDef start fill:#339af0,color:#fff
classDef next fill:#9775fa,color:#fff
classDef last fill:#ced4da
```

### Step 3: Highlight Key Conventions

Identify and document patterns the codebase follows:
- Naming conventions (file naming, class naming, variable naming)
- Directory organization pattern (feature-based? layer-based? hybrid?)
- Error handling pattern (exceptions? result types? error codes?)
- Testing convention (co-located? separate directory? naming pattern?)
- Dependency injection pattern (if any)

### Step 4: Mark Danger Zones

For each module with known complexity or coupling issues, add a brief warning:
- "OrderService: high complexity, only modify with full test suite running"
- "legacy/: no tests, use Characterization Tests before changing"

Do NOT use Iron Law format — use plain warnings. This is orientation, not diagnosis.

### Step 5: Build a Domain Glossary

Define up to 15 key domain terms in plain language. Link each term to its use
in a class, method or constant. Flag ambiguous meanings for confirmation.

### Step 6: Suggest First Tasks

Based on the dependency map, suggest 2-3 low-risk areas where a new developer could make
their first contribution. For each, name a starting file and a relevant test or
observable check. Offer fewer tasks if the evidence supports fewer.

---

## Output Template

```
# Codebase Tour: [Project Name]

## Overview
[2-3 sentence summary of what the project does and its tech stack]

## Module Map
[Mermaid graph with reading-order colors]

## Module Guide
[One paragraph per top-level module: what it does, what it depends on, key files to read]

## Conventions
[Bullet list of patterns this codebase follows]

## Danger Zones
[Bullet list of areas to be careful with, or "None identified in the inspected scope"]

## Domain Glossary
| Term | Meaning |
|------|---------|

## Suggested First Tasks
[Suggested first changes with starting files and checks]
```
