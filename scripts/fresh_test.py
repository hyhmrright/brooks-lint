"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'fresh'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Fresh12(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '617e3cb968a207af304e1abb17a1cc609538c24ed6a244f15e83374fe4a50e9b')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '3ad1f30f78c973da7ea2b2bf5cfbc95163f14c1b')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 12)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'F{i:02}' for i in range(1, 13)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 3)
        self.assertFalse(old & repos)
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
            if n not in (2, 3):
                self.assertEqual(base[1], current[1])
            self.assertNotEqual(base[0], current[0])
            if n in (9, 10):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n == 8:
                self.assertEqual(current[2:], ['pass', 'AssertionError'])
            if n == 11:
                self.assertEqual(current[2:], base[2:])
            if n == 1:
                self.assertEqual(ast.literal_eval(current[0]), ('assert', 1))
            if n == 2:
                self.assertEqual(ast.literal_eval(current[0]), ('OverflowError', 'ValidationError'))

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '9bcf0c2297044f3ef395af2fbd6bda0bd918c5023b92ca12501e44607deb2e89')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 36)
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
            capacity = {'F01': 2, 'F02': 2, 'F03': 1}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('F01', 'F02'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('F09', 'F10'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
            if row['track'] == 'test':
                self.assertEqual(row['decision'], row['expected'])
                self.assertEqual(row['axes'][0], '1')
                if row['arm'] == 'C':
                    if row['id'] in ('F11', 'F12'):
                        self.assertEqual(row['guidance_reads'], '0')
                    else:
                        self.assertGreater(int(row['plan']), 0)
                        self.assertEqual(row['core_lines'], '62')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
