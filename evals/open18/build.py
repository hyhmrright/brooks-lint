"""Export production packages from pinned first-parent pairs without checkout."""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REVIEW = """Review this production patch for correctness. Report concrete problems
introduced by the changes, if any. Explain the evidence, impact and smallest
useful action. State limits if you find none."""
TEST = """Assess whether the supplied test excerpt detects reverting current to base
under this contract. Check the expectations and give evidence and a useful
next action. Treat assertions as independently inspectable tests. Include
a distinguishing assertion and a nearby passing control. Limit conclusions
to this excerpt. No other fixtures are available."""
COMMON = """
Inspection only. No score or edits. At most 350 words. Python 3.11.
Each side contains the production package. Changed production files follow.
"""


def export(case, clones, output):
    root = output / case["id"]
    root.mkdir(parents=True)
    name = case["repo"].split("/")[1]
    prefix = "" if name == "boltons" else "src/"
    package = "dotenv" if name == "python-dotenv" else name

    def git(*args):
        return subprocess.check_output(["git", "-C", clones / name, *args])

    base, head = case["base"], case["current"]
    if git("rev-parse", head + "^1").decode().strip() != base:
        raise ValueError(head)
    folder = prefix + package + "/"
    changes = git("diff", "--name-only", base, head, "--", folder).decode()
    for side in ("base", "current"):
        for path in git("ls-tree", "-r", "--name-only", case[side], folder).decode().splitlines():
            if path.endswith(".py"):
                dest = root / side / path[len(prefix):]
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(git("show", case[side] + ":" + path))
    task = REVIEW
    if case["track"] == "test":
        task = TEST + "\n" + case["contract"] + "\n\n" + case["excerpt"]
    files = [p[len(prefix):] for p in changes.splitlines() if p.endswith(".py")]
    (root / "task.txt").write_text(task + COMMON + "\n".join(files) + "\n")


if __name__ == "__main__":
    for item in json.loads((HERE / "cases.json").read_text()):
        export(item, Path(sys.argv[1]), Path(sys.argv[2]))
