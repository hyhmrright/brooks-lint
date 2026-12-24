"""Offline regression checks. Never import the upstream replay runner."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1] / "evals" / "pr30"
sys.path.insert(0, str(ROOT))
import build

KEYS = json.loads((ROOT / "oracle.json").read_text())


class PR30(unittest.TestCase):
    def test_freeze(self):
        files = ["cases.json", "oracle.json", "protocol.md", "build.py", "replay.py"]
        digest = hashlib.sha256()
        for name in files:
            digest.update((ROOT / name).read_bytes())
        self.assertEqual(digest.hexdigest(), "64cf58e5ab274fa59b0d2a493a9dded4be988d8c4d65e1f4e5b30039ca603b62")

    def test_inventory(self):
        cases = build.CASES
        ids = [f"P{i:02}" for i in range(1, 31)]
        for rows in [cases, KEYS]:
            self.assertEqual([row["id"] for row in rows], ids)
        for field in ["url", "merge", "sha256"]:
            self.assertEqual(len({case[field] for case in cases}), 30)
        counts = Counter()
        for case, key in zip(cases, KEYS):
            repo = case["url"].split("/")[-3]
            counts[repo, case["track"]] += 1
            self.assertRegex(case["url"], r"^https://github.com/[^/]+/[^/]+/pull/[1-9]\d*$")
            for field in ["base", "merge"]:
                self.assertRegex(case[field], r"^[0-9a-f]{40}$")
            self.assertRegex(case["sha256"], r"^[0-9a-f]{64}$")
            self.assertEqual(case["track"] == "test", "test" in case)
            self.assertEqual(key["before"][1], key["after"][1])
            if case["track"] == "review":
                self.assertEqual(case["hideBase"], key["decision"] == "unknown")
            else:
                self.assertFalse(case["hideBase"])
                self.assertNotEqual(key["before"][0], key["after"][0])
        self.assertEqual(len(counts), 6)
        self.assertEqual(set(counts.values()), {5})
        self.assertEqual(Counter(k["decision"] for k in KEYS), dict(
            introduced=3, inherited=1, fixed=8, caught=6, gap=6, unknown=6))

    def test_blind_export_and_drift(self):
        case = dict(build.CASES[3], family="hidden-family-marker")
        parent = (case["base"] + "\n").encode()
        with patch.object(build.subprocess, "check_output", side_effect=[
            parent, b"more_itertools/more.py\n", b"current source",
        ]):
            packet = build.snapshot(case, Path("."))
        self.assertEqual(set(packet), {"task.txt", "current/more_itertools/more.py"})
        for field in ["id", "url", "base", "merge", "family"]:
            self.assertNotIn(case[field].encode(), packet["task.txt"])
        with tempfile.TemporaryDirectory() as tmp, patch.object(build, "snapshot", return_value=packet):
            target = Path(tmp) / "packet"
            pinned = dict(case, sha256=build.digest(packet))
            packet["base/leak.py"] = b"unexpected"
            with self.assertRaisesRegex(ValueError, "drift"):
                build.export(pinned, Path("."), target)
            self.assertFalse(target.exists())

    def test_wrong_parent(self):
        with patch.object(build.subprocess, "check_output", return_value=b"wrong"):
            with self.assertRaisesRegex(ValueError, "first parent"):
                build.snapshot(build.CASES[0], Path("."))


if __name__ == "__main__":
    unittest.main()
