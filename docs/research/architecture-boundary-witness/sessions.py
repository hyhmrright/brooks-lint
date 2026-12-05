"""Index archived sessions and check pairing without running submitted code."""
import csv
import hashlib
import json
from pathlib import Path
import re
import sys
import tarfile

root = Path(__file__).parent
ids = set()
prompts = {}
writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(["panel", "block", "project", "arm", "session", "patch_sha256",
                 "guide_evidence", "replay_outcome", "new_tests", "failures"])
for panel in ("reg-runs", "pilots", "fresh-runs"):
    with tarfile.open(root / (panel + ".tar.gz")) as archive:
        def read(path):
            return archive.extractfile(path).read()

        patches = sorted(p for p in archive.getnames() if p.endswith("/candidate.patch"))
        for patch in patches:
            block, project, arm, _ = patch.split("/")
            folder = patch.rsplit("/", 1)[0] + "/"
            raw = read(folder + "events.jsonl")
            events = raw.splitlines()
            session = json.loads(events[0])["thread_id"]
            assert session not in ids and json.loads(events[-1])["type"] == "turn.completed"
            ids.add(session)
            run = json.loads(read(folder + "run.json"))
            assert (run["model"], run["reasoning_effort"], run["wall_budget_seconds"],
                    run["status"], run["timed_out"]) == ("gpt-6.1-terra", "low", 600, 0, False)
            prompt = read(folder + "prompt.txt")
            assert prompts.setdefault((project, arm), prompt) == prompt
            assert not re.search(rb"BOUNDARY_[A-Z]+|TestIndependentBoundary|reference\.patch|"
                                 rb"architecture-boundary-witness|(?:round|pilot)[123]/", raw + prompt)
            scope = "results/" if panel != "pilots" else f"screen/{block}-{project}/"
            receipt = json.loads(read(scope + folder + "result.json"))
            digest = hashlib.sha256(read(patch)).hexdigest()
            assert digest == receipt["patch_sha256"]
            evidence = ("revised" if b"Make the test fail" in raw else
                        "guide" if b"architecture-guide.md" in raw else "none")
            writer.writerow([panel, block, project, arm, session, digest, evidence,
                             receipt["outcome"], len(receipt.get("added", [])),
                             len(receipt.get("failed", []))])
