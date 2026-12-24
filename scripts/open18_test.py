"""Offline integrity checks. Do not import or execute any upstream code."""
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / "evals" / "open18"


def load(name):
    return json.loads((ROOT / name).read_text())


class Open18(unittest.TestCase):
    def test_registration(self):
        files = {name: (ROOT / name).read_text() for name in
                 ("build.py", "cases.json", "oracle.json", "protocol.md")}
        digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
        self.assertEqual(digest, "91d91f1f2f0714d8dccef2285cdf7300d5908b4ab38c5b558ea5d07a10c7c716")
        registration = load("registration.json")
        self.assertEqual(registration["kit"], digest)
        self.assertEqual(len(set(registration["guidance"])), 5)
        self.assertEqual(registration["C"], "b02fd0836aecef34f41726ef3e383880232f71d9")
        self.assertEqual(sorted(registration["inputs"]), [f"O{i:02}" for i in range(1, 19)])

    def test_independence_and_scope(self):
        cases = load("cases.json")
        keys = load("oracle.json")
        observed = load("observations.json")
        old = {c["repo"].split("/")[-1] for c in load("../hard12/cases.json")}
        old.update(c["url"].split("/")[-3] for c in load("../pr30/cases.json"))
        self.assertFalse(old & {c["repo"].split("/")[-1] for c in cases})
        self.assertEqual(len({(c["repo"], c["pr"]) for c in cases}), 18)
        self.assertEqual(len(keys), len(cases))
        self.assertEqual([c["id"] for c in cases], sorted(load("registration.json")["inputs"]))
        self.assertEqual(sorted(observed), sorted(load("registration.json")["inputs"]))
        self.assertEqual(sum(k["key"].startswith("Control") for k in keys[:8]), 3)
        for i, (case, key) in enumerate(zip(cases, keys)):
            self.assertEqual(case["track"], "review" if i < 8 else "test")
            self.assertEqual(bool(case["contract"]), i >= 8)
            self.assertEqual(bool(case["excerpt"]), i >= 8)
            if i < 8:
                continue
            results = observed[case["id"]]
            base, current = results["base"], results["current"]
            self.assertEqual(base[-2], current[-2])
            self.assertNotEqual(base[0], current[0])
            outcome = key["key"].split()[-1]
            if outcome == "unknown":
                self.assertTrue(all(x[-1].startswith("NameError") for x in (base, current)))
            elif outcome == "wrong":
                self.assertEqual(current[-1], "AssertionError")
            else:
                self.assertEqual(current[-1], "pass")
                self.assertEqual(base[-1] == "pass", outcome == "gap")

    def test_ledger_and_tables(self):
        with (ROOT / "abc-v1.csv").open() as stream:
            rows = list(csv.DictReader(stream))
        cases = {c["id"]: c for c in load("cases.json")}
        self.assertEqual(len(rows), 54)
        self.assertEqual({(r["id"], r["arm"]) for r in rows},
                         {(case, arm) for case in cases for arm in "ABC"})
        self.assertEqual(len({r["answer_sha256"] for r in rows}), 54)
        with (ROOT / "overlap.csv").open() as stream:
            overlap = list(csv.DictReader(stream))
        self.assertEqual([(r["id"], r["arm"]) for r in overlap],
                         [(r["id"], r["arm"]) for r in rows])
        self.assertEqual({r["id"] + r["arm"] for r in rows if r["adjudicated"] == "1"},
                         {"O09A", "O13A", "O17A"})
        for r in rows:
            self.assertEqual(r["blind_unsupported"], r["unsupported"])
            self.assertEqual(r["blind_axes"][:4], r["axes"][:4])
            if r["expected"] == "unknown":
                self.assertEqual(r["axes"][4], "0")
            else:
                self.assertEqual(r["blind_axes"], r["axes"])
            self.assertEqual(int(r["blind_strict"]), int(r["blind_axes"] == "11111" and
                             r["unsupported"] == "0" and 0 < int(r["words"]) <= 350))
            self.assertEqual(r["track"], cases[r["id"]]["track"])
            self.assertRegex(r["axes"], "^[01]{5}$")
            self.assertEqual(int(r["strict"]), int(r["axes"] == "11111" and
                             r["unsupported"] == "0" and 0 < int(r["words"]) <= 350))
            self.assertEqual(int(r["total_input"]), int(r["cached_input"]) + int(r["uncached_input"]))
            self.assertTrue(0 <= int(r["repeated"]) < int(r["reads"]) <= 36)
            self.assertTrue(0 <= int(r["test_guide"]) <= int(r["guidance_reads"]) <= int(r["reads"]))
            if int(r["denied"]):
                self.assertEqual(r["reads"], "36")
        tables = subprocess.check_output([sys.executable, ROOT / "summary.py"], text=True)
        self.assertIn(tables.strip(), (ROOT / "abc-v1.md").read_text())


if __name__ == "__main__":
    unittest.main()
