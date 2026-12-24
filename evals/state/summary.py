"""Regenerate the comparison from the audited ledger, excluding graders."""
import csv
from pathlib import Path
from statistics import median

with Path(__file__).with_name('abc-v1.csv').open() as stream:
    rows = list(csv.DictReader(stream))

for track in ('review', 'test'):
    print(f'### {track.title()}')
    print()
    measure = 'hits' if track == 'review' else 'request'
    label = 'Hits' if track == 'review' else 'Requests'
    print(f'| Arm | {label} | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|')
    passes = {}
    for arm in 'ABC':
        group = [r for r in rows if r['track'] == track and r['arm'] == arm]
        passes[arm] = {r['id'] for r in group if int(r['strict'])}
        values = []
        for key in (measure, 'strict', 'blind_strict', 'unsupported', 'total_input', 'uncached_input',
                    'output', 'seconds', 'reads', 'denied', 'repeated'):
            combine = median if key in ('uncached_input', 'output', 'seconds', 'reads') else sum
            value = combine(float(r[key] or 0) for r in group)
            values.append(f'{value:,.2f}'.rstrip('0').rstrip('.'))
        print('| ' + ' | '.join([arm, *values]) + ' |')
    print()
    for arm in 'AB':
        wins = sorted(passes['C'] - passes[arm])
        losses = sorted(passes[arm] - passes['C'])
        print(f"C vs {arm} gained {', '.join(wins) or 'none'} and lost {', '.join(losses) or 'none'}.")
    print()
