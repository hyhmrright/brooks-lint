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

ROOT = Path(__file__).resolve().parents[1] / 'evals' / 'cross72'


def load(name):
    return json.loads((ROOT / name).read_text())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Cross72(unittest.TestCase):
    def test_frozen(self):
        reg = load('registration.json')
        files = {name: (ROOT / name).read_text() for name in reg['files']}
        self.assertEqual(hashlib.sha256((ROOT / 'registration.json').read_bytes()).hexdigest(),
                         'e1061b8c527f1778530096afd17f2bfd8f79984999e1151f21456b1152eee477')
        self.assertEqual(digest(files), reg['kit'])
        self.assertEqual({name: digest(text) for name, text in files.items()}, reg['files'])
        self.assertEqual(reg['C'], '60598bf538b5c9c9f56fdb5e69ceaa824af405b0')
        self.assertEqual(reg['B'], 'a74a685b5020ce93cc1c0c9895b865972386394a')
        self.assertEqual(len(set(reg['guidance'])), 5)
        self.assertEqual(len(set(reg['inputs'].values())), 72)

    def test_selection_and_replay(self):
        cases = load('cases.json')
        ids = [f'R{i:02}' for i in range(1, 73)]
        self.assertEqual([c['id'] for c in cases], ids)
        self.assertEqual(sorted(load('registration.json')['inputs']), ids)
        self.assertEqual([k['id'] for k in load('oracle.json')], ids)
        old = {c['repo'] if 'repo' in c else c['url'].split('/pull/')[0].removeprefix('https://github.com/')
               for name in ('pr30', 'hard12', 'open18', 'deep12', 'state', 'transfer', 'fresh', 'gate', 'persist', 'persist/negative', 'holdout', 'final36', 'final36/supplement', 'recheck42', 'storage48', 'behavior54', 'behavior54/supplement', 'paths62', 'paths62/supplement')
               for c in load('../' + name + '/cases.json')}
        repos = {c['repo'] for c in cases}
        self.assertEqual(len(repos), 5)
        self.assertFalse(set(map(str.lower, old)) & set(map(str.lower, repos)))
        self.assertEqual(len({(c['repo'], c['pr']) for c in cases}), 72)
        runpy.run_path(str(ROOT / 'preflight.py'))['verify'](ROOT)
        for i, c in enumerate(cases, 1):
            self.assertEqual(c['track'], 'review' if i <= 44 else 'test')
            if i <= 44:
                self.assertFalse(c['tests'] or c['setup'] or c['contract'])
            else:
                self.assertEqual(len(c['tests']), 1 if i in (71, 72) else 3 if i in (57, 60, 63) else 2)
        for line in (ROOT / 'observations.txt').read_text().splitlines()[44:]:
            base, current = ast.literal_eval(line[4:])
            for value in [base[1], *current[:2]]:
                self.assertNotIn('Error', value)
            self.assertNotIn('ModuleNotFoundError', base[0])

    def rows(self):
        with (ROOT / 'abc-v1.csv').open() as f:
            return list(csv.DictReader(f))

    def test_integrity(self):
        rows = self.rows()
        self.assertEqual(len({r['answer_sha256'] for r in rows}), 216)
        for r in rows:
            groups = list(map(int, r['read_groups'].split()))
            budget = not int(r['denied']) and (r['arm'] != 'C' or
                                               len(groups) <= 3 and max(groups) <= 8)
            self.assertEqual(int(r['budget_ok']), int(budget))
            self.assertEqual(int(r['strict']), int(budget and r['axes'] == '11111' and
                             not int(r['unsupported']) and 0 < int(r['words']) <= 350))
            self.assertLessEqual(int(r['reads']), 36)
            self.assertEqual(sum(map(int, r['read_groups'].split())),
                             int(r['reads']) + int(r['denied']))
            self.assertRegex(r['axes'], '^[01]{5}$')
            if r['id'] <= 'R04':
                self.assertEqual(int(r['hits']) == 2, r['axes'][0] == '1')
                self.assertEqual(r['trace'], r['axes'][1])

    def test_fail_closed(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        rows = self.rows()
        for bad in (rows[:-1], rows[:-1] + rows[:1]):
            with self.assertRaises(ValueError):
                evaluate(bad)
        for field, value in [('eligible', '0'), ('track', 'test'), ('cached_input', '-1')]:
            with self.assertRaises(ValueError):
                evaluate([dict(rows[0], **{field: value})] + rows[1:])

    def test_paired_losses(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        for name, axis in [('Independent paired', 0), ('Probe paired', 2)]:
            rows = self.rows()
            for r in rows:
                r['axes'] = '11111'
            self.assertTrue(evaluate(rows)[name])
            next(r for r in rows if r['id']=='R62' and r['arm']=='C')['axes'] = (
                '1'*axis + '0' + '1'*(4-axis))
            self.assertFalse(evaluate(rows)[name])

    def test_probes(self):
        lines = (ROOT / 'probe-observations.txt').read_text().splitlines()
        evidence = {line[:4]: line.split()[1:] for line in lines}
        self.assertEqual(len(evidence), 84)
        for r in self.rows():
            if r['track'] == 'test' and r['axes'][2] == '1':
                before, after, left, right = evidence[r['id'] + r['arm']]
                self.assertNotEqual(before, 'pass')
                self.assertEqual([after, left, right], ['pass'] * 3)

    def test_control_floor(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        rows = self.rows()
        for cutoff in (35, 36):
            for r in rows:
                if r['track'] == 'review':
                    r['eligible'] = str(int(int(r['id'][1:]) <= cutoff))
            self.assertEqual(evaluate(rows)['Control coverage'], cutoff == 36)

    def test_read_groups(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        rows = self.rows()
        for r in rows:
            if r['arm'] == 'C':
                r.update(read_groups='8 8 8', reads='24', denied='0')
        self.assertTrue(evaluate(rows)['Read groups'])
        target = next(r for r in rows if r['arm'] == 'C')
        for groups in ('9 8 7', '6 6 6 6'):
            target['read_groups'] = groups
            self.assertFalse(evaluate(rows)['Read groups'])
        target['read_groups'] = '8'
        with self.assertRaises(ValueError):
            evaluate(rows)

    def test_ambient(self):
        lines = (ROOT / 'ambient.txt').read_text().splitlines()
        self.assertEqual(lines, (ROOT / 'ambient-linux.txt').read_text().splitlines())
        self.assertEqual([line[:3] for line in lines], [f'R{i:02}' for i in range(5, 41)])
        for line in lines:
            self.assertEqual(ast.literal_eval(line[4:]),
                             ['(False, True, True)', '(True, True, True)'])
        for r in self.rows():
            if 'R05' <= r['id'] <= 'R40':
                self.assertEqual(r['eligible'], '0')

    def test_supplement(self):
        root = ROOT / 'supplement'
        reg = load('supplement/registration.json')
        self.assertEqual(hashlib.sha256((root / 'registration.json').read_bytes()).hexdigest(),
                         '97d65940386a649e25d757eba4122b767c9d3ccc8c27ce957070ab98a5ce98c6')
        self.assertEqual(digest({p: (root / p).read_text() for p in reg['files']}), reg['kit'])
        for key in ['B', 'C', 'guidance', 'model', 'settings']:
            self.assertEqual(reg[key], load('registration.json')[key])
        cases = load('supplement/cases.json')
        self.assertEqual({c['repo'] for c in cases}, {'pygments/pygments'})
        self.assertEqual(len({c['pr'] for c in cases}), 28)
        observed = (root / 'observations.txt').read_text().splitlines()
        self.assertEqual(observed, (root / 'linux.txt').read_text().splitlines())
        self.assertEqual([line[:3] for line in observed], sorted(reg['inputs']))
        for line in observed:
            a, b = ast.literal_eval(line[4:])
            self.assertEqual(a[1], b[1])
            self.assertTrue(all(x != y for x, y in zip(ast.literal_eval(a[0]), ast.literal_eval(b[0]))))
        with (root / 'abc-v1.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['supplement']
        evaluate(rows)
        with self.assertRaises(ValueError):
            evaluate(rows[:-1])

    def test_cost_and_quality_are_separate(self):
        evaluate = runpy.run_path(str(ROOT / 'gates.py'))['evaluate']
        rows = self.rows()
        for r in rows:
            if r['track'] == 'test':
                r['strict'] = '1'
        self.assertTrue(evaluate(rows)['Test paired'])
        next(r for r in rows if r['id'] == 'R62' and r['arm'] == 'C')['strict'] = '0'
        self.assertFalse(evaluate(rows)['Test paired'])
        next(r for r in rows if r['id'] == 'R45' and r['arm'] == 'C')['request'] = '1'
        self.assertFalse(evaluate(rows)['Test requests'])

    def test_report(self):
        text = subprocess.check_output([sys.executable, ROOT / 'summary.py'], text=True)
        self.assertIn(text.strip(), (ROOT / 'abc-v1.md').read_text())


if __name__ == '__main__':
    unittest.main()
