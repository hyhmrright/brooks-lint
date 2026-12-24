"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'gate'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Gate18(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), '69560b1bc1b1a43c476889e618beddf682f698c848912a5b693d9d6b1034fecc')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], 'c6e64fadca974ea7b94483a8bd58a07d58a8fd18')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 18)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'G{i:02}' for i in range(1, 19)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 3)
        self.assertFalse(old & repos)
        self.assertEqual(len({c['url'] for c in cases}), 18)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 8 else 'test')
            if n <= 8:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            if n > 2:
                self.assertEqual(base[1], current[1])
            self.assertNotEqual(base[0], current[0])
            if n in (11, 12, 15):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n in (10, 14):
                self.assertEqual(current[2:], ['pass', 'AssertionError'])
            if n == 17:
                self.assertEqual(current[2:], base[2:])
            if n in (9, 13, 16):
                self.assertEqual(base[2:], ['pass', 'AssertionError'])
                self.assertEqual(current[2:], ['pass', 'pass'])
            if n == 1:
                self.assertEqual(ast.literal_eval(current[0]), {'a': [{'y': 2}]})
                self.assertIn('BoxKeyError', current[1])

    def test_gate_counterexamples(self):
        import runpy
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        with self.assertRaises(ValueError):
            evaluate(rows[:-1])
        by_id = {r['id'] + r['arm']: r for r in rows}
        for i in range(9, 19):
            for a in 'ABC':
                by_id[f'G{i:02}{a}']['strict'] = '0'
        by_id['G09A']['strict'] = by_id['G10C']['strict'] = '1'
        self.assertFalse(evaluate(rows)['Test paired'])
        by_id['G09C']['strict'] = '1'
        self.assertTrue(evaluate(rows)['Test paired'])
        for i in range(1, 9):
            for a in 'BC':
                by_id[f'G{i:02}{a}']['total_input'] = '100'
        by_id['G07C']['total_input'] = '99'
        self.assertTrue(evaluate(rows)['Review input'])
        by_id['G07C']['total_input'] = '100'
        self.assertFalse(evaluate(rows)['Review input'])
        by_id['G01C'].update(hits='2', trace='0', unsupported='1')
        result = evaluate(rows)
        self.assertFalse(result['Review traces'])
        self.assertFalse(result['Review supported'])

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), 'd8a07989810d2676464749275fbfe08b67092f4f7465df0bde805bc78025545d')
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
            capacity = {'G01': 2, 'G02': 2, 'G03': 1, 'G04': 2}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('G01', 'G04'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('G11', 'G12', 'G15'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
            self.assertEqual(int(row['eligible']), int(row['id'] not in ('G07', 'G08')))
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
