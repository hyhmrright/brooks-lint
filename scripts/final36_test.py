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

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'final36'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Final36(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '0a8fd24d7e44ecaa114cda76f29c6b709ff3012bba40fef55f49383b962c3bde')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '69e1cf0bc9a916293e3d9392d7a15af86dcd8ee3')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 36)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'F{i:02}' for i in range(1, 37)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh', 'gate', 'persist', 'persist/negative', 'holdout')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 4)
        supplement = {c['repo'] for c in load('supplement/cases.json')}
        self.assertEqual(len(supplement), 2)
        self.assertFalse(supplement & repos)
        self.assertFalse(old & (repos | supplement))
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases}), 36)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 18 else 'test')
            if n <= 18:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            if n <= 4 or n > 18:
                self.assertNotEqual(base, current)
            if n in (21, 24, 27, 30):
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
        for gate, index in [('Independent paired', 0), ('Probe paired', 2)]:
            triple = [r for r in rows if r['id'] == 'F30']
            for row in rows:
                row['axes'] = '11111'
            self.assertTrue(evaluate(rows)[gate])
            triple[2]['axes'] = '1' * index + '0' + '1' * (4 - index)
            self.assertFalse(evaluate(rows)[gate])
        for gate, key, value in [('Read denials', 'denied', '1'), ('Answer budget', 'words', '351'),
                                 ('Standard input', 'total_input', '99999999')]:
            self.assertTrue(evaluate(rows)[gate])
            case = next(r for r in rows if r['id'] == 'F30' and r['arm'] == 'C')
            old = case[key]
            case[key] = value
            self.assertFalse(evaluate(rows)[gate])
            case[key] = old

    def test_supplement(self):
        path = ROOT / 'supplement'
        reg = load('supplement/registration.json')
        main = load('registration.json')
        for key in ('B', 'C', 'model', 'settings', 'guidance'):
            self.assertEqual(reg[key], main[key])
        files = {name: (path / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '4ce286552e0cdc2c761784f673faa0da1dfb6e5a9a031e47e3b2d259c0218ff6')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual(reg['files'], {name: digest(value) for name, value in files.items()})
        cases = load('supplement/cases.json')
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases}), 6)
        self.assertEqual([c['id'] for c in cases], [f'N{i:02}' for i in range(1, 7)])
        self.assertEqual(sorted(reg['inputs']), [c['id'] for c in cases])
        self.assertTrue(all(c['track'] == 'review' and not c['tests'] for c in cases))
        with (path / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(digest(rows), '80e0f240641dbbe199035e706e082ffc02c018f5adc3f1a93773ca586f04cdad')
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in cases for a in 'ABC'])
        for row in rows:
            self.assertEqual(int(row['total_input']), int(row['cached_input']) + int(row['uncached_input']))
            self.assertEqual(row['eligible'], next(r['eligible'] for r in rows if r['id'] == row['id']))

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '5b3f8477a3717d3525de492e8d9b1ecb01b3f984e223bbfe0cad30757ae420c8')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 108)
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
            capacity = {'F01': 2, 'F02': 2, 'F03': 2, 'F04': 1}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('F01', 'F02', 'F03', 'F04'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('F21', 'F24', 'F27', 'F30'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
