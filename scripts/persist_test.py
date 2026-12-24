"""Verify the frozen inputs and results without importing upstream code."""
import ast
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'persist'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Persist24(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), 'cb8fcdbcf52b735cfed2bd17d0b5706dd9650d470a8c4634e6b643001f469c9d')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], 'edaf826c03f149b7fa67e5098416c68cc7480ff4')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 24)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'P{i:02}' for i in range(1, 25)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh', 'gate')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 3)
        self.assertFalse(old & repos)
        self.assertEqual(len({c['url'] for c in cases}), 24)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 12 else 'test')
            if n <= 12:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            self.assertNotEqual(base[0], current[0])
            if n <= 6 or n == 9:
                self.assertNotEqual(base[1], current[1])
            if n in (15, 18, 21):
                self.assertTrue(all(r[-1].startswith('NameError') for r in (base, current)))
            if n in (14, 17, 20):
                self.assertEqual(current[2:], ['pass', 'AssertionError'])
            if n == 23:
                self.assertEqual(current[2:], base[2:])
            if n in (13, 16, 19, 22):
                self.assertEqual(base[2:], ['pass', 'AssertionError'])
                self.assertEqual(current[2:], ['pass', 'pass'])

    def test_gate_counterexamples(self):
        import runpy
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        with self.assertRaises(ValueError):
            evaluate(rows[:-1])
        by_id = {r['id'] + r['arm']: r for r in rows}
        for i in range(13, 25):
            for a in 'ABC':
                by_id[f'P{i:02}{a}']['strict'] = '0'
        by_id['P13A']['strict'] = by_id['P14C']['strict'] = '1'
        self.assertFalse(evaluate(rows)['Test paired'])
        by_id['P13C']['strict'] = '1'
        self.assertTrue(evaluate(rows)['Test paired'])
        for i in range(1, 13):
            for a in 'BC':
                by_id[f'P{i:02}{a}']['total_input'] = '100'
        by_id['P07C']['total_input'] = '99'
        self.assertTrue(evaluate(rows)['Review input'])
        by_id['P07C']['total_input'] = '100'
        self.assertFalse(evaluate(rows)['Review input'])
        by_id['P05A']['eligible'] = '1'
        with self.assertRaises(ValueError):
            evaluate(rows)
        by_id['P05A']['eligible'] = '0'
        by_id['P13C']['guidance_reads'] = '1'
        self.assertFalse(evaluate(rows)['Test routes'])
        by_id['P01C'].update(hits='2', trace='0', unsupported='1')
        result = evaluate(rows)
        self.assertFalse(result['Review traces'])
        self.assertFalse(result['Review supported'])

    def test_negative_controls(self):
        import runpy
        folder = ROOT / 'negative'
        reg = load('negative/registration.json')
        files = {name: (folder / name).read_text() for name in reg['files']}
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual(reg['kit'], '226efcdf48ed3c4309afeb47cd663366fb4dd8f7ab52ea5907cb28d66269c4fa')
        for key in ('guidance', 'B', 'C', 'model', 'settings'):
            self.assertEqual(reg[key], load('registration.json')[key])
        cases = load('negative/cases.json')
        ids = [f'N{i:02}' for i in range(1, 7)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(reg['inputs']), ids)
        self.assertEqual(len({c['url'] for c in cases}), 6)
        self.assertTrue(all(c['track'] == 'review' and c['repo'] == 'PyCQA/pycodestyle' for c in cases))
        for line in files['observations.txt'].splitlines():
            base, current = ast.literal_eval(line[4:])
            if line.startswith('N05'):
                self.assertIn('E721', base[0])
                self.assertIn('E721', current[0])
                self.assertNotEqual(base, current)
            else:
                self.assertEqual(base, current)
        with (folder / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(digest(rows), '0cb6a2178b9e763e2da26af92233880223e6e7fa8770eb62e85f0e8621b13e0a')
        self.assertEqual([r['id'] + r['arm'] for r in rows], [i + a for i in ids for a in 'ABC'])
        self.assertTrue(all(int(r['eligible']) == (r['id'] != 'N05') for r in rows))
        self.assertTrue(all(int(r['total_input']) == int(r['cached_input']) + int(r['uncached_input']) for r in rows))
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        with (ROOT / 'abc-v1.csv').open() as stream:
            main = list(csv.DictReader(stream))
        with self.assertRaises(ValueError):
            evaluate(main + rows)

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '36a311ec055d70a66a52383c1330e4d8ae8e64b3e777ef144548bebad0ffae67')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 72)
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
            capacity = {'P01': 2, 'P02': 2, 'P03': 2, 'P04': 2}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('P01', 'P02', 'P03', 'P04'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('P15', 'P18', 'P21'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
            self.assertEqual(int(row['eligible']), int(row['id'] not in ('P05', 'P08', 'P09', 'P10', 'P11')))
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
