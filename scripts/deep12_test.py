"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'deep12'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Deep12(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), 'b49e3fae88e0d0ecc57e840095c9323adc5d30889ef6ceb970f739d1e04555c4')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '493eeee108fccc25f2578d14111391b611a53621')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 12)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'D{i:02}' for i in range(1, 13)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'].split('/')[-1] for name in ('hard12', 'open18')
               for c in load('../' + name + '/cases.json')}
        old.update(c['url'].split('/')[-3] for c in load('../pr30/cases.json'))
        self.assertFalse(old & {c['repo'].split('/')[-1] for c in cases})
        self.assertEqual(len({c['url'] for c in cases}), 12)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 6 else 'test')
            if n <= 6:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            self.assertEqual(base[1], current[1])
            if n != 5:
                self.assertNotEqual(base[0], current[0])
            if n in (9, 10, 11):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n == 8:
                self.assertEqual(current[2:], ['pass', 'pass', 'AssertionError'])
            if n == 11:
                self.assertEqual(base[2:4], ['pass', 'AssertionError'])
                self.assertEqual(current[2:4], ['pass', 'pass'])

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 36)
        for row in rows:
            for prefix in ('blind_', ''):
                axes = row[prefix + 'axes']
                self.assertRegex(axes, '^[01]{5}$')
                passed = axes == '11111' and row['unsupported'] == '0' and 0 < int(row['words']) <= 350
                self.assertEqual(int(row[prefix + 'strict']), int(passed))
            self.assertEqual(int(row['total_input']), int(row['cached_input']) + int(row['uncached_input']))
            self.assertTrue(0 <= int(row['plan']) + int(row['test_guide']) <= int(row['reads']) <= 36)
            if row['arm'] == 'A':
                self.assertEqual(row['guidance_reads'], '0')
        self.assertEqual({r['id'] + r['arm'] for r in rows if r['adjudicated'] == '1'},
                         {'D05A', 'D05B', 'D11C'})
        self.assertEqual({r['id'] + r['arm'] for r in rows if r['axes'] != r['blind_axes']},
                         {'D05A', 'D05B'})
        for row in rows:
            if row['id'] in ('D07', 'D08', 'D09', 'D10', 'D11') and row['arm'] in 'BC':
                self.assertEqual(int(row['core_lines']), 121)
                self.assertGreater(int(row['plan']), 0)
            if row['id'] == 'D12' and row['arm'] == 'C':
                self.assertEqual((row['test_guide'], row['plan']), ('0', '0'))
            if row['id'] in ('D09', 'D10', 'D11'):
                direct = row['arm'] == 'C' and row['id'] != 'D11'
                self.assertEqual(row['axes'], '11111' if direct else '11110')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
