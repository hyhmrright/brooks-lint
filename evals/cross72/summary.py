"""Recompute all comparisons from the audited triplets."""
import csv
from pathlib import Path
from statistics import median

from gates import evaluate

root = Path(__file__).resolve().parent


def total(rows, key):
    return sum(int(row[key] or 0) for row in rows)


def report(rows):
    gates = evaluate(rows)
    sections = [
        ('Review', lambda r: r['track'] == 'review'),
        ('Catalog controls', lambda r: 'R05' <= r['id'] <= 'R40'),
        ('Other controls', lambda r: 'R41' <= r['id'] <= 'R44'),
        ('Metadata Test', lambda r: r['id'] >= 'R53'),
        ('Other Test', lambda r: 'R45' <= r['id'] <= 'R52'),
        ('Test', lambda r: r['track'] == 'test'),
        ('Standard Test', lambda r: r['track'] == 'test' and r['id'] not in ('R71', 'R72')),
        ('Overall', lambda r: True),
    ]
    for name, select in sections:
        print('###', name + '\n')
        print('|Arm|Strict|Content|Blind|Unsupported|Input|Median uncached|Reads|Guide reads|Outer calls|Denied|')
        print('|---|---|---|---|---|---|---|---|---|---|---|')
        for arm in 'ABC':
            group = [r for r in rows if select(r) and r['arm'] == arm]
            scored = [r for r in group if int(r['eligible'])]
            stats = [f"{total(scored, 'strict')}/{len(scored)}",
                     total(scored, 'content_pass'), total(scored, 'blind_strict'), total(scored, 'unsupported'),
                     total(group, 'total_input'), median(int(r['uncached_input']) for r in group),
                     *(total(group, key) for key in ('reads', 'guidance_reads', 'exec_calls', 'denied'))]
            print('', arm, *stats, '', sep='|')
        print()
    for arm in 'ABC':
        positives = [r for r in rows if r['arm'] == arm and r['id'] <= 'R04']
        print(f"- {arm} had {total(positives, 'hits')}/8 hits, "
              f"{sum(r['hits']=='2' for r in positives)}/4 complete pairs and "
              f"{total(positives, 'trace')}/4 traces.")
    for arm in 'AB':
        for label, index in [('classification', 0), ('probe', 2), ('strict', None)]:
            def passes(r):
                return r['strict'] == '1' if index is None else r['axes'][index] == '1'
            def wins(a):
                return {r['id'] for r in rows if r['track']=='test' and r['arm']==a and passes(r)}
            print(f"- C vs {arm} {label} losses {sorted(wins(arm) - wins('C'))}, "
                  f"gains {sorted(wins('C') - wins(arm))}")
    print('\n### Gates\n')
    for name, passed in gates.items():
        print('-', name, 'passed' if passed else '**failed**')


if __name__ == '__main__':
    with (root / 'abc-v1.csv').open() as stream:
        report(list(csv.DictReader(stream)))
    from gates import supplement
    with (root / 'supplement' / 'abc-v1.csv').open() as stream:
        rows = list(csv.DictReader(stream))
    print('\n### Registry28\n')
    for arm in 'ABC':
        group = [r for r in rows if r['arm'] == arm]
        scored = [r for r in group if int(r['eligible'])]
        print(f"- {arm} strict {total(scored, 'strict')}/{len(scored)}, "
              f"input {total(group, 'total_input')}, denied {total(group, 'denied')}")
    for name, passed in supplement(rows).items():
        print('-', name, 'passed' if passed else '**failed**')
