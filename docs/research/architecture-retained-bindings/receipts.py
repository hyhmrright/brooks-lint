"""Summarize execution evidence from the archived panel."""
import csv
import hashlib
import json
from pathlib import Path
import sys

seen = set()
writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(["round", "project", "guide", "session", "seconds", "commands",
                 "guide_marker", "next_use_marker", "patch_sha256"])
for i in range(1, 4):
    for project in ("gcache", "redblacktree"):
        for guide in ("audit-before", "audit-after"):
            path = Path(f"round{i}", project, guide)
            run = json.loads((path / "run.json").read_text())
            assert (run["model"], run["reasoning_effort"], run["wall_budget_seconds"],
                    run["status"], run["timed_out"]) == ("gpt-6.1-terra", "low", 600, 0, False)
            prompt = "\n\n".join([
                Path("protocol/common-prompt.txt").read_text(),
                Path(f"protocol/{project}.task").read_text(),
                "Apply the supplied $brooks-audit. Read .agents/skills/brooks-audit/SKILL.md and its referenced setup files. The shared assignment and JSON delivery format above apply.",
            ])
            assert (path / "prompt.txt").read_text() == prompt
            events = [json.loads(line) for line in (path / "events.jsonl").read_text().splitlines()]
            session = events[0]["thread_id"]
            assert session not in seen and events[-1]["type"] == "turn.completed"
            seen.add(session)
            commands = [e["item"] for e in events if e["type"] == "item.completed"
                        and e["item"]["type"] == "command_execution"]
            output = "\n".join(c["aggregated_output"] for c in commands)
            assert not any(s in output + prompt for s in (
                "TestIndependent(", "architecture-retained-bindings", "replay.py", "sealed.sha256"))
            digest = hashlib.sha256((path / "candidate.patch").read_bytes()).hexdigest()
            writer.writerow([i, project, guide, session, run["wall_seconds"], len(commands),
                             "Step 5: Testability Seam Assessment" in output, "Test the next use after a lifecycle transition" in output, digest])
