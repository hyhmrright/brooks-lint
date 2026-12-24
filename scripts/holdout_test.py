"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import runpy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'holdout'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Holdout32(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '750fcfe4552a4947cd319257bd7035e9c10b1134f746a2e4ba6eb87a0fe44b26')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], 'f0908a59a018494c17795e32e8e0622b4b96dd50')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 32)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'H{i:02}' for i in range(1, 33)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh', 'gate', 'persist', 'persist/negative')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 3)
        self.assertFalse(old & repos)
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases}), 32)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 16 else 'test')
            if n <= 16:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            if n <= 4 or n > 16:
                self.assertNotEqual(base[0], current[0])
            if n in (19, 22, 25, 28):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))

    def test_gates(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        with self.assertRaises(ValueError):
            evaluate(rows[:-1])
        with self.assertRaises(ValueError):
            evaluate(rows[:-1] + rows[:1])
        for row in rows:
            if row['arm'] == 'C':
                row.update(denied='0', words='100', strict='1', total_input='1')
        for gate, key, value in [('Read denials', 'denied', '1'), ('Answer budget', 'words', '351'),
                                 ('Standard input', 'total_input', '99999999')]:
            self.assertTrue(evaluate(rows)[gate])
            case = next(r for r in rows if r['id'] == 'H30' and r['arm'] == 'C')
            old = case[key]
            case[key] = value
            self.assertFalse(evaluate(rows)[gate])
            case[key] = old

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), 'd98435e0bae39869ce80f883eba99116288de8cb0ae4a69e949d902c54d79ee9')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 96)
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
            capacity = {'H01': 2, 'H02': 2, 'H03': 2, 'H04': 1}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('H01', 'H02', 'H03', 'H04'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('H19', 'H22', 'H25', 'H28'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
