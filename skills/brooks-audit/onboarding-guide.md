# Codebase Onboarding Guide

Explain the inspected codebase in reading order. Omit Health Score and Iron Law findings.

### Step 1: Map the Territory

- Read the entry points and module boundaries in scope (architecture-guide Step 0). Trace one typical request or command so the newcomer can follow it through real files.
- Output: a plain-language overview of what each top-level module does (one sentence each)
- Group into layers: "Things users interact with", "Business logic", "Infrastructure"

### Step 2: Draw the Dependency Map

Use architecture Step 1 with reading-order colors replacing severity colors.
Start with entry points and core domain (blue), then supporting modules (purple),
then infrastructure, generated code and utilities (gray).

Add numbered labels: `CoreModule["1. CoreModule"]`

```
classDef start fill:#339af0,color:#fff
classDef next fill:#9775fa,color:#fff
classDef last fill:#ced4da
```

### Step 3: Highlight Key Conventions

Cite observed naming, folder layout, error handling, test placement and injection patterns.

### Step 4: Mark Danger Zones

Give brief plain warnings for evidenced complexity, coupling or missing protection.
Mention relevant checks before editing.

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
