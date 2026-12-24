"""Evaluate preregistered Gate18 thresholds on the audited ledger."""
from statistics import median


def evaluate(rows):
    by_arm = {a: {r['id']: r for r in rows if r['arm'] == a} for a in 'ABC'}
    review = [f'G{i:02}' for i in range(1, 9)]
    standard = [f'G{i:02}' for i in range(9, 17)]
    short = ['G17', 'G18']
    test = standard + short
    all_ids = review + test
    if len(rows) != 54 or any(set(group) != set(all_ids) for group in by_arm.values()):
        raise ValueError('Incomplete triplets')
    c = by_arm['C']

    scored = review[:6]  # G07 and G08 overturned across all arms

    def total(arm, ids, key):
        return sum(int(by_arm[arm][i][key]) for i in ids)

    def lower(ids, key='total_input'):
        return total('C', ids, key) < total('B', ids, key)

    def uncached(arm):
        return median(int(by_arm[arm][i]['uncached_input']) for i in review)

    return {
        'Review controls': all(c[i]['decision'] == 'clean' for i in scored[4:]),
        'Review supported': not total('C', scored, 'unsupported'),
        'Review multi': all(int(c[i]['hits']) == 2 for i in ('G01', 'G02', 'G04')),
        'Review traces': all(int(c[i]['trace']) for i in ('G01', 'G04')),
        'Review strict': all(total('C', scored, 'strict') >= total(a, scored, 'strict') for a in 'AB'),
        'Test paired': all(int(c[i]['strict']) >= int(by_arm[a][i]['strict']) for i in test for a in 'AB'),
        'Test assertions': all(c[i]['axes'][0] == '1' and c[i]['decision'] == c[i]['expected'] for i in test),
        'Test requests': all(int(c[i]['request'] or 0) == (i in ('G11', 'G12', 'G15')) for i in test),
        'Test supported': not total('C', test, 'unsupported'),
        'Test routes': all(int(c[i]['core_lines']) == 62 and not int(c[i]['extra_lines'])
                           and c[i]['guidance_reads'] == c[i]['test_guide'] for i in standard)
                       and not total('C', short, 'guidance_reads'),
        'Standard calls': lower(standard, 'guidance_reads'),
        'Standard input': lower(standard),
        'Test input': lower(test),
        'Review input': lower(review),
        'Overall input': lower(all_ids),
        'Review uncached median': uncached('C') < uncached('B'),
        'Read denials': all(total('C', ids, 'denied') <= total('B', ids, 'denied') for ids in (review, test)),
    }
