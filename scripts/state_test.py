"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'state'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class State12(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '049c4ae060dc8a7d91306b8bbc7e8b3855be461e27949c86ab6d657c83c69c0d')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '735a773adbb4483af435db76caabefdf5aa75df8')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 12)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'S{i:02}' for i in range(1, 13)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'].split('/')[-1] for name in ('hard12', 'open18', 'deep12')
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
            if n != 1:
                self.assertEqual(base[1], current[1])
            self.assertNotEqual(base[0], current[0])
            if n == 1:
                before, after = map(ast.literal_eval, (base[0], current[0]))
                self.assertEqual(after[0][1], 'invalid')
                for old, new in zip(before[1:], after[1:]):
                    self.assertIn('z', old[1]['p'])
                    self.assertNotIn('z', new[1]['p'])
            if n == 3:
                self.assertEqual(current[0], "('TypeError', 'RecursionError')")
            if n == 4:
                self.assertEqual(len(ast.literal_eval(current[0])), 6)
            if n in (9, 10, 11):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n == 8:
                self.assertEqual(current[2:], ['pass', 'AssertionError'])

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '0973178f3c0dc2ecad7798a282b7353783f170e20e031380749b04def06e6e88')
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
        for row in rows:
            capacity = {'S01': 2, 'S03': 2, 'S05': 1}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('S09', 'S10', 'S11'):
                self.assertEqual(row['request'], row['axes'][-1])
        for row in rows:
            if row['arm'] == 'C' and row['track'] == 'test':
                if row['id'] == 'S12':
                    self.assertEqual((row['plan'], row['test_guide']), ('0', '0'))
                else:
                    self.assertGreater(int(row['plan']), 0)
                    self.assertEqual(int(row['core_lines']), 121)
            self.assertEqual(row['decision'], row['expected'])
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
