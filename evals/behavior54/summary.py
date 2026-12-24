"""Regenerate the comparison from the audited ledger, excluding graders."""
import csv
from gates import evaluate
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
        eligible = [r for r in group if r['eligible'] == '1']
        passes[arm] = {r['id'] for r in eligible if int(r['strict'])}
        values = []
        for key in (measure, 'strict', 'blind_strict', 'unsupported', 'total_input', 'uncached_input',
                    'output', 'seconds', 'reads', 'denied', 'repeated'):
            combine = median if key in ('uncached_input', 'output', 'seconds', 'reads') else sum
            source = eligible if key in (measure, 'strict', 'blind_strict', 'unsupported') else group
            value = combine(float(r[key] or 0) for r in source)
            values.append(f'{value:,.2f}'.rstrip('0').rstrip('.'))
        print('| ' + ' | '.join([arm, *values]) + ' |')
    print()
    for arm in 'AB':
        wins = sorted(passes['C'] - passes[arm])
        losses = sorted(passes[arm] - passes['C'])
        print(f"C vs {arm} gained {', '.join(wins) or 'none'} and lost {', '.join(losses) or 'none'}.")
    print()

print('### Mechanism and route checks\n')
print('| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |')
print('|---|---|---|---|---|---|---|---|')
for arm in 'ABC':
    group = {r['id']: r for r in rows if r['arm'] == arm}
    multi = sum(int(group[t]['hits']) == 2 for t in ('R01', 'R02', 'R03'))
    traces = sum(int(r['trace'] or 0) for r in group.values())
    standard = [group[f'R{i:02}'] for i in range(31, 53)]
    tokens = sum(int(r['total_input']) for r in standard)
    reads = sum(int(r['reads']) for r in standard)
    guides = sum(int(r['guidance_reads']) for r in standard)
    overall = sum(int(r['total_input']) for r in group.values())
    short = sum(int(group[t]['total_input']) for t in ('R53', 'R54'))
    print(f'| {arm} | {multi}/3 | {traces}/3 | {tokens:,} | {reads} | {guides} | {short:,} | {overall:,} |')

failed = [name for name, passed in evaluate(rows).items() if not passed]
print()
print('Failed gates include ' + ', '.join(failed) + '.' if failed else 'All frozen gates passed.')

print('\n### Independent Test checks\n')
for bit, name in [(0, 'Classification'), (2, 'Probe with control')]:
    passing = {arm: {r['id'] for r in rows if r['track'] == 'test'
                     and r['arm'] == arm and r['axes'][bit] == '1'} for arm in 'ABC'}
    totals = ', '.join(f'{a} {len(passing[a])}/24' for a in 'ABC')
    losses = ', '.join(sorted((passing['A'] | passing['B']) - passing['C'])) or 'none'
    print(f'{name} passed in {totals}. C paired losses against either comparator were {losses}.')
    print()

print('### Read batches and controls\n')
for arm in 'ABC':
    for track in ('review', 'test'):
        group = [r for r in rows if r['arm'] == arm and r['track'] == track]
        chunks = [list(map(int, r['read_groups'].split())) for r in group]
        outside = sum(len(g) > 3 or max(g) > 8 for g in chunks)
        print(f"{arm} {track} exceeded three groups of up to eight in {outside}/{len(group)} answers.")
        if track == 'review':
            controls = [r for r in group if r['eligible'] == '1' and r['expected'] == 'clean']
            print(f"Retained alarms {sum(r['decision'] != 'clean' for r in controls)}/{len(controls)}.")
        else:
            outer = sum(int(r['exec_calls']) for r in group if r['id'] <= 'R52')
            print(f"Standard outer calls {outer}.")
        print()

print('### Separate supplemental controls\n')
with Path(__file__).with_name('supplement').joinpath('abc-v1.csv').open() as stream:
    extra = list(csv.DictReader(stream))
print('| Arm | Alarms | Strict | Unsupported | Denials | Budget failures | Input |')
print('|---|---|---|---|---|---|---|')
for arm in 'ABC':
    group = [r for r in extra if r['arm'] == arm]
    kept = [r for r in group if int(r['eligible'])]
    alarms = sum(r['decision'] != 'clean' for r in kept)
    strict = sum(int(r['strict']) for r in kept)
    unsupported = sum(int(r['unsupported']) for r in kept)
    denied = sum(int(r['denied']) for r in group)
    over = sum(not 0 < int(r['words']) <= 350 for r in group)
    tokens = sum(int(r['total_input']) for r in group)
    print(f'| {arm} | {alarms}/{len(kept)} | {strict}/{len(kept)} | {unsupported} | {denied} | {over} | {tokens:,} |')
