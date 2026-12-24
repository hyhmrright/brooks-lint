"""Regenerate the Open18 tables locally from the per-answer ledger."""
import csv
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parent


def table(header, rows):
    yield "| " + " | ".join(header) + " |"
    yield "| " + " | ".join("---" for _ in header) + " |"
    for row in rows:
        yield "| " + " | ".join(map(str, row)) + " |"
    yield ""


def tables(data):
    quality, paired, cost = [], [], []
    for track in ("review", "test"):
        groups = {}
        for arm in "ABC":
            rows = [r for r in data if r["arm"] == arm and r["track"] == track]
            groups[arm] = {r["id"]: int(r["strict"]) for r in rows}

            def total(key):
                return sum(int(r[key]) for r in rows)

            def middle(key):
                return round(median(float(r[key]) for r in rows), 2)

            axes = [sum(int(r["axes"][i]) for r in rows) for i in range(5)]
            found = sum(r["expected"] == "found" and r["axes"][0] == "1" for r in rows)
            alarms = sum(r["expected"] == "clean" and r["axes"][0] == "0" for r in rows)
            quality.append([track, arm, len(rows), total("strict"), *axes,
                            found if track == "review" else "—",
                            alarms if track == "review" else "—", total("unsupported")])
            cost.append([track, arm, total("total_input"), middle("uncached_input"),
                         middle("output"), middle("seconds"), middle("reads"),
                         total("denied"), total("repeated")])
        for x, y in ("CA", "CB", "BA"):
            pairs = [(v, groups[y][k]) for k, v in groups[x].items()]
            paired.append([track, f"{x} vs {y}", pairs.count((1, 0)), pairs.count((0, 1)),
                           pairs.count((1, 1)), pairs.count((0, 0))])
    yield from table(["Track", "Arm", "N", "Strict", "Decision", "Evidence", "Witness",
                      "Specificity", "Action", "Found", "Alarms", "Unsupported"], quality)
    yield from table(["Track", "Pair", "Wins", "Losses", "Both pass", "Both fail"], paired)
    yield from table(["Track", "Arm", "Total input", "Uncached", "Output", "Seconds",
                      "Reads", "Denied", "Repeated"], cost)


if __name__ == "__main__":
    with (ROOT / "abc-v1.csv").open() as stream:
        print("\n".join(tables(list(csv.DictReader(stream)))))
