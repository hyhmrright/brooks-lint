# Paired source extraction experiment

Before discovery, freeze two new upstream commits, source extractor, input
grid, reference function and prompt. Use three isolated low-reasoning Codex
runs per entry. Withhold generated edits, grid and answers. These projects
share test ancestry and a domain. They are a paired translation check.

Use native scoped tests. Reject edits caught by tests, edits with no
observed change and witnesses that disagree with the independent reference
on the original. Record original implementation mismatches separately.
Group surviving edits within one duty only if all outputs agree on the
reference-valid fixed grid. Check each reported input independently.
Measure exact per-round recall, union, two-of-three and three-of-three
behavior coverage, computed score range and equal-score diagnosis changes.
A compatible output without a verified edit is only a review candidate.
Keep any later probes out of frozen recall. Require complete repeated
coverage, consistent diagnoses, correct arithmetic and at most five points
of spread for acceptance.

An additional assisted arm supplies the extracted line and duty names,
including protected duties, before its own six runs. Compare it separately
against autonomous discovery. Both arms use the same frozen replay.
