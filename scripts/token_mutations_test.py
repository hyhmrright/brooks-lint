import unittest

from token_mutations import generate


class TokenChanges(unittest.TestCase):
    def test_seed_reproducibility_and_independent_controls(self):
        for table in ("('t','true','yes','1')", "{'t','true','yes','1'}",
                      "frozenset(('t','true','yes','1'))"):
            source = f"WORDS = {table}\ndef accept(s): return s.lower() in WORDS\n"
            edits = generate(source, 'accept', 'seed')
            self.assertEqual(edits, generate(source, 'accept', 'seed'))
            self.assertNotEqual(edits, generate(source, 'accept', 'other'))
            self.assertEqual(len(edits), 16)
            for edit in edits:
                env = {}
                exec(edit['source'], env)
                self.assertEqual(env['accept'](edit['witness']), not edit['group'].startswith('omit:'))
                self.assertFalse(env['accept']('not-a-word!'))

    def test_side_effects_and_nested_decisions_are_not_duplicated(self):
        for expression in ("fetch() in ('yes', 'true', '1')", "lambda: s in ('yes', 'true', '1')"):
            with self.assertRaises(ValueError):
                generate(f'def f(s): return {expression}', 'f', 'seed')

    def test_unknown_tables_and_calls_are_rejected_without_evaluation(self):
        for expression in ('load()', "('one', 'two')", "('yes', str(1), 't')", 'MISSING'):
            with self.assertRaises(ValueError):
                generate(f'def f(s): return s in {expression}', 'f', 'seed')


if __name__ == '__main__':
    unittest.main()
