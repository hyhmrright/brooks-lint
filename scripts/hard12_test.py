"""Verify the frozen panel without importing any upstream modules."""
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1] / "evals" / "hard12"


def load(name):
    return json.loads((ROOT / name).read_text())


class Hard12(unittest.TestCase):
    def test_freeze(self):
        files = {name: (ROOT / name).read_text() for name in
                 ("build.py", "cases.json", "oracle.json", "protocol.md")}
        digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
        self.assertEqual(digest, "38e29edeaf3327fa7a62deddc7663c83ce6dbe738ac5b6534e1e4b564591954b")
        self.assertEqual(load("registration.json")["kit"], digest)

    def test_balance_and_controls(self):
        cases = load("cases.json")
        keys = load("oracle.json")
        ids = [f"H{i:02}" for i in range(1, 13)]
        for items in (cases, keys):
            self.assertEqual([c["id"] for c in items], ids)
        self.assertEqual(sorted(load("registration.json")["inputs"]), ids)
        old = json.loads((ROOT.parent / "pr30" / "cases.json").read_text())
        self.assertFalse({c["repo"].split("/")[-1] for c in cases} &
                         {c["url"].split("/")[-3] for c in old})
        self.assertEqual(len({(c["repo"], c["pr"]) for c in cases}), 12)
        counts = Counter((c["repo"], c["track"]) for c in cases)
        self.assertEqual(sorted(counts.values()), [2] * 6)
        for case, key in zip(cases, keys):
            self.assertEqual(key["base"][1], key["current"][1])
            self.assertEqual(bool(case["excerpt"]), case["track"] == "test")
            if case["excerpt"] and key["decision"] != "unknown":
                self.assertEqual(key["current"][-1], "pass")
                self.assertEqual(key["decision"] == "gap", key["base"][-1] == "pass")

    def test_ledger(self):
        keys = {item["id"]: item["decision"] for item in load("oracle.json")}
        cases = {item["id"]: item for item in load("cases.json")}
        with (ROOT / "abc-v1.csv").open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows), 36)
        self.assertEqual({(r["id"], r["arm"]) for r in rows},
                         {(case, arm) for case in cases for arm in "ABC"})
        self.assertEqual(len({r["answer_sha256"] for r in rows}), 36)
        for row in rows:
            case = cases[row["id"]]
            self.assertEqual(row["track"], case["track"])
            self.assertEqual(row["expected"], keys[row["id"]])
            self.assertRegex(row["axes"], "^[01]{5}$")
            self.assertEqual(row["axes"][0] == "1", row["decision"] == row["expected"])
            self.assertEqual(int(row["total_input"]),
                             int(row["cached_input"]) + int(row["uncached_input"]))
            self.assertTrue(0 < int(row["reads"]) <= 36)
            if int(row["denied"]):
                self.assertEqual(row["reads"], "36")
            self.assertTrue(0 <= int(row["guidance_reads"]) <= int(row["reads"]))
            self.assertRegex(row["answer_sha256"], "^[a-f0-9]{64}$")


if __name__ == "__main__":
    unittest.main()
