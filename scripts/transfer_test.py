"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'transfer'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Transfer18(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), 'f7c7291af0d25c4d7ba5bc1d6c4e54a63ae59a6946ddc0ffaadd18f3caa67703')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '6f48b08f0b406ae420210cae4e786861ec2fefd3')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 18)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'T{i:02}' for i in range(1, 19)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['current'] for name in ('hard12', 'open18', 'deep12', 'state')
               for c in load('../' + name + '/cases.json')}
        self.assertFalse(old & {c['current'] for c in cases})
        for name in ('pr30', 'state'):
            urls = {c['url'] for c in load('../' + name + '/cases.json')}
            self.assertFalse(urls & {c['url'] for c in cases})
        self.assertEqual(len({c['url'] for c in cases}), 18)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 9 else 'test')
            if n <= 9:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            self.assertEqual(base[1], current[1])
            self.assertNotEqual(base[0], current[0])
            if n in (12, 13, 14):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n in (11, 16):
                self.assertEqual(current[2:], ['pass', 'AssertionError'])
            if n == 17:
                self.assertEqual(current[2:], base[2:])
            if n == 5:
                before, after = map(ast.literal_eval, (base[0], current[0]))
                self.assertIn('# hi', before[0][0])
                self.assertNotIn('# hi', after[0][0])
                self.assertEqual(after[1][1], before[1][1] + '\n')

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '6af8e776ee72fae1587aa49c93eff2bb7732064a75aac83f1abfe0eddbab73d1')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 54)
        for row in rows:
            for prefix in ('blind_', ''):
                axes = row[prefix + 'axes']
                self.assertRegex(axes, '^[01]{5}$')
                passed = axes == '11111' and row[prefix + 'unsupported'] == '0' and 0 < int(row['words']) <= 350
                self.assertEqual(int(row[prefix + 'strict']), int(passed))
            self.assertEqual(int(row['total_input']), int(row['cached_input']) + int(row['uncached_input']))
            self.assertTrue(0 <= int(row['plan']) + int(row['test_guide']) <= int(row['reads']) <= 36)
            if row['arm'] == 'A':
                self.assertEqual(row['guidance_reads'], '0')
        for row in rows:
            self.assertEqual(int(row['quarantined']), int(row['id'] == 'T08'))
            capacity = {'T01': 2, 'T02': 1, 'T03': 2, 'T04': 2, 'T05': 2}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('T02', 'T04', 'T05'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('T12', 'T13', 'T14'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
            if row['track'] == 'test':
                self.assertEqual(row['decision'], row['expected'])
                self.assertEqual(row['axes'][0], '1')
                if row['arm'] == 'C':
                    if row['id'] in ('T17', 'T18'):
                        self.assertEqual(row['guidance_reads'], '0')
                    else:
                        self.assertGreater(int(row['plan']), 0)
                        self.assertEqual(row['core_lines'], '121')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
