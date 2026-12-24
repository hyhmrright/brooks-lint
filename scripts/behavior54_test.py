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

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'behavior54'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Behavior54(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(hashlib.sha256((ROOT / 'registration.json').read_bytes()).hexdigest(),
                         '75d98ea3454852551c77c138a0dad2bcacaa86bca8fadd8f07d6dd929e21256e')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '205f144dc524ac95ad31a328e7dbc157b43844f5')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 54)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'R{i:02}' for i in range(1, 55)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh', 'gate', 'persist', 'persist/negative', 'holdout', 'final36', 'final36/supplement', 'recheck42', 'storage48')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 4)
        self.assertFalse(old & repos)
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases}), 54)
        lines = (ROOT / 'observations.txt').read_text().splitlines()
        self.assertEqual([line[:3] for line in lines], ids)
        for n, (case, line) in enumerate(zip(cases, lines), 1):
            self.assertEqual(case['track'], 'review' if n <= 30 else 'test')
            if n <= 30:
                self.assertFalse(case['contract'] or case['tests'] or case['setup'])
            base, current = ast.literal_eval(line[4:])
            self.assertEqual(len(base), 2 + len(case['tests']))
            self.assertEqual(len(base), len(current))
            self.assertNotEqual(base[0], current[0])
            if 4 <= n <= 30:
                self.assertEqual(base[1], current[1])
                self.assertNotIn('Error', current[0])
            if n > 30:
                self.assertEqual(current[:2], ['True', 'True'])
                self.assertEqual(base[1], 'True')
                self.assertNotEqual(base[0], 'True')
            if n in (34, 38, 42, 46):
                self.assertTrue(all(r[3].startswith('NameError') for r in (base, current)))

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
            triple = [r for r in rows if r['id'] == 'R36']
            for row in rows:
                row['axes'] = '11111'
            self.assertTrue(evaluate(rows)[gate])
            triple[2]['axes'] = '1' * index + '0' + '1' * (4 - index)
            self.assertFalse(evaluate(rows)[gate])
        for gate, key, value in [('Read denials', 'denied', '1'), ('Answer budget', 'words', '351'),
                                 ('Standard input', 'total_input', '99999999')]:
            self.assertTrue(evaluate(rows)[gate])
            case = next(r for r in rows if r['id'] == 'R36' and r['arm'] == 'C')
            old = case[key]
            case[key] = value
            self.assertFalse(evaluate(rows)[gate])
            case[key] = old

    def test_review_and_read_limits(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        for row in rows:
            if row['arm'] == 'C':
                row.update(hits='2', trace='1', reads='0', decision='clean')
        for name, key, bad, identifier in [
            ('Review multi', 'hits', '1', 'R02'),
            ('Review traces', 'trace', '0', 'R01'),
            ('Review controls', 'decision', 'alarm', next(r['id'] for r in rows
                if r['eligible'] == '1' and r['expected'] == 'clean')),
            ('Standard reads', 'reads', '9999', 'R40'),
        ]:
            self.assertTrue(evaluate(rows)[name])
            case = next(r for r in rows if r['arm'] == 'C' and r['id'] == identifier)
            old = case[key]
            case[key] = bad
            self.assertFalse(evaluate(rows)[name])
            case[key] = old

    def test_supplement(self):
        reg = load('supplement/registration.json')
        folder = ROOT / 'supplement'
        self.assertEqual(hashlib.sha256((folder / 'registration.json').read_bytes()).hexdigest(),
                         'f7f499bdda1e2da3262b576a682ec6578231621148dd25d325408f827dda72d7')
        self.assertEqual(digest({p: (folder / p).read_text() for p in reg['files']}), reg['kit'])
        for key in ['B', 'C', 'guidance', 'settings', 'model']:
            self.assertEqual(reg[key], load('registration.json')[key])
        cases = load('supplement/cases.json')
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases + load('cases.json')}), 70)
        self.assertEqual(sorted(reg['inputs']), [c['id'] for c in cases])
        for line in (folder / 'observations.txt').read_text().splitlines():
            base, current = ast.literal_eval(line[4:])
            self.assertNotEqual(base[0], current[0])
            self.assertEqual(base[1], current[1])
        with (folder / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in cases for a in 'ABC'])
        self.assertEqual(digest(rows), '1410dc62ed01b78538c4341fbfbfd0ad6b1e821b70af786aa4e84bbd099c0802')
        self.assertEqual(len({r['id'] for r in rows if int(r['eligible'])}), 4)
        for case in cases:
            self.assertEqual(len({r['eligible'] for r in rows if r['id'] == case['id']}), 1)

    def test_candidate_probes(self):
        lines = (ROOT / 'probe-observations.txt').read_text().splitlines()
        self.assertEqual([l[:3] for l in lines], [f'R{i:02}' for i in range(31, 55)])
        for line in lines:
            base, current = ast.literal_eval(line[4:])
            self.assertNotEqual(base[0], 'pass')
            self.assertEqual(base[1], 'pass')
            self.assertEqual(current, ['pass', 'pass'])

    def test_ledger(self):
        with (ROOT / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual([r['id'] + r['arm'] for r in rows],
                         [c['id'] + a for c in load('cases.json') for a in 'ABC'])
        self.assertEqual(digest(rows), '8e3b9a1c64b805cbe6d3cb8991aaf3b68b35d7672272457fae3bc8ff49733220')
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 162)
        for row in rows:
            groups = list(map(int, row['read_groups'].split()))
            self.assertEqual(sum(groups), int(row['reads']) + int(row['denied']))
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
            capacity = {'R01': 2, 'R02': 2, 'R03': 2}.get(row['id'], 0)
            self.assertTrue(0 <= int(row['hits']) <= capacity)
            if capacity and int(row['strict']):
                self.assertEqual(int(row['hits']), capacity)
            if row['id'] in ('R01', 'R02', 'R03'):
                self.assertIn(row['trace'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['trace'], '1')
            else:
                self.assertEqual(row['trace'], '')
            if row['id'] in ('R34', 'R38', 'R42', 'R46'):
                self.assertIn(row['request'], ('0', '1'))
                if int(row['strict']):
                    self.assertEqual(row['request'], '1')
        tables = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(tables.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
