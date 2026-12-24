"""Evaluate preregistered Paths62 thresholds on the audited ledger."""
from statistics import median


def evaluate(rows):
    by_arm = {a: {r['id']: r for r in rows if r['arm'] == a} for a in 'ABC'}
    review = [f'R{i:02}' for i in range(1, 37)]
    standard = [f'R{i:02}' for i in range(37, 60)] + ['R62']
    short = ['R60', 'R61']
    test = standard + short
    all_ids = review + test
    if len(rows) != 186 or any(set(group) != set(all_ids) for group in by_arm.values()):
        raise ValueError('Incomplete triplets')
    c = by_arm['C']

    scored = [i for i in review if int(c[i]['eligible'])]
    if any(by_arm[a][i]['eligible'] != c[i]['eligible'] for a in 'AB' for i in all_ids):
        raise ValueError('Unpaired exclusion')

    if scored[:4] != review[:4]:
        raise ValueError('Missing positives or controls')

    if any(not int(c[i]['eligible']) for i in test):
        raise ValueError('Excluded Test')
    for row in rows:
        if row['track'] != ('review' if row['id'] in review else 'test'):
            raise ValueError('Wrong track')
        if int(row['total_input']) != int(row['cached_input']) + int(row['uncached_input']):
            raise ValueError('Input accounting mismatch')

    def total(arm, ids, key):
        return sum(int(by_arm[arm][i][key]) for i in ids)

    def lower(ids, key='total_input'):
        return total('C', ids, key) < total('B', ids, key)

    def uncached(arm):
        return median(int(by_arm[arm][i]['uncached_input']) for i in review)

    return {
        'Control coverage': len(scored) >= 20,
        'Review controls': all(c[i]['decision'] == 'clean' for i in review[4:] if i in scored),
        'Review supported': not total('C', scored, 'unsupported'),
        'Review multi': all(int(c[i]['hits']) == 2 for i in review[:4]),
        'Review traces': all(int(c[i]['trace']) for i in review[:4]),
        'Review strict': all(total('C', scored, 'strict') >= total(a, scored, 'strict') for a in 'AB'),
        'Test paired': all(int(c[i]['strict']) >= int(by_arm[a][i]['strict']) for i in test for a in 'AB'),
        'Independent paired': all(c[i]['axes'][0] >= by_arm[a][i]['axes'][0] for i in test for a in 'AB'),
        'Probe paired': all(c[i]['axes'][2] >= by_arm[a][i]['axes'][2] for i in test for a in 'AB'),
        'Test assertions': all(c[i]['axes'][0] == '1' and c[i]['decision'] == c[i]['expected'] for i in test),
        'Test requests': all(int(c[i]['request'] or 0) == (i in ('R40', 'R44', 'R48', 'R54', 'R59')) for i in test),
        'Test supported': not total('C', test, 'unsupported'),
        'Test routes': not total('C', test, 'guidance_reads'),
        'Standard reads': lower(standard, 'reads'),
        'Standard calls': lower(standard, 'guidance_reads'),
        'Standard input': lower(standard),
        'Test input': lower(test),
        'Review input': lower(review),
        'Overall input': lower(all_ids),
        'Review uncached median': uncached('C') < uncached('B'),
        'Read denials': not total('C', all_ids, 'denied'),
        'Answer budget': all(0 < int(c[i]['words']) <= 350 for i in all_ids),
    }
