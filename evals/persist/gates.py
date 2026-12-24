"""Evaluate preregistered Persist24 thresholds on the audited ledger."""
from statistics import median


def evaluate(rows):
    by_arm = {a: {r['id']: r for r in rows if r['arm'] == a} for a in 'ABC'}
    review = [f'P{i:02}' for i in range(1, 13)]
    standard = [f'P{i:02}' for i in range(13, 23)]
    short = ['P23', 'P24']
    test = standard + short
    all_ids = review + test
    if len(rows) != 72 or any(set(group) != set(all_ids) for group in by_arm.values()):
        raise ValueError('Incomplete triplets')
    c = by_arm['C']

    scored = [i for i in review if int(c[i]['eligible'])]
    if any(by_arm[a][i]['eligible'] != c[i]['eligible'] for a in 'AB' for i in all_ids):
        raise ValueError('Unpaired exclusion')

    def total(arm, ids, key):
        return sum(int(by_arm[arm][i][key]) for i in ids)

    def lower(ids, key='total_input'):
        return total('C', ids, key) < total('B', ids, key)

    def uncached(arm):
        return median(int(by_arm[arm][i]['uncached_input']) for i in review)

    return {
        'Review controls': all(c[i]['decision'] == 'clean' for i in scored[4:]),
        'Review supported': not total('C', scored, 'unsupported'),
        'Review multi': all(int(c[i]['hits']) == 2 for i in ('P01', 'P02', 'P03', 'P04')),
        'Review traces': all(int(c[i]['trace']) for i in ('P01', 'P02', 'P03', 'P04')),
        'Review strict': all(total('C', scored, 'strict') >= total(a, scored, 'strict') for a in 'AB'),
        'Test paired': all(int(c[i]['strict']) >= int(by_arm[a][i]['strict']) for i in test for a in 'AB'),
        'Test assertions': all(c[i]['axes'][0] == '1' and c[i]['decision'] == c[i]['expected'] for i in test),
        'Test requests': all(int(c[i]['request'] or 0) == (i in ('P15', 'P18', 'P21')) for i in test),
        'Test supported': not total('C', test, 'unsupported'),
        'Test routes': not total('C', test, 'guidance_reads'),
        'Standard calls': lower(standard, 'guidance_reads'),
        'Standard input': lower(standard),
        'Test input': lower(test),
        'Review input': lower(review),
        'Overall input': lower(all_ids),
        'Review uncached median': uncached('C') < uncached('B'),
        'Read denials': all(total('C', ids, 'denied') <= total('B', ids, 'denied') for ids in (review, test)),
    }
