import unittest

from alias_variants import mutate, variants, vocabulary


class AliasVariants(unittest.TestCase):
    def setUp(self):
        self.source = '''TRUE_VALUES = {"yes", "true", "1"}
FALSE_VALUES = {"no", "false", "0"}
def strtobool(s):
    value = s.lower()
    if value in TRUE_VALUES:
        return True
    if value in FALSE_VALUES:
        return False
    raise ValueError()
'''
        self.groups = vocabulary('strtobool', self.source)

    def test_equivalent_tables_across_languages(self):
        go = '''func StrToBool(s string) (bool, error) {
    switch lower {
    case "1", "true", "yes":
    case "0", "no", "false":
    }
}'''
        ts = """const TRUTHY = [true, 1, '1', 'yes', 'true'];
const FALSY = [false, 0, '0', 'no', 'false'];"""
        self.assertEqual(vocabulary('StrToBool', go), self.groups)
        self.assertEqual(vocabulary('parseBoolean', ts), self.groups)

    def test_bidirectional_edits_preserve_control_outputs(self):
        plan = variants(self.groups, 'first')
        self.assertEqual(len(plan), 18)
        self.assertEqual(plan, variants(self.groups, 'first'))
        self.assertNotEqual(plan, variants(self.groups, 'second'))
        for edit in plan:
            env = {}
            exec(mutate(self.source, 'strtobool', edit), env)
            call = env['strtobool']
            if edit['kind'] == 'omit':
                with self.assertRaises(ValueError):
                    call(edit['witness'])
            else:
                self.assertIs(call(edit['witness']), edit['flag'])
                self.assertIs(call('yes'), True)
                self.assertIs(call('no'), False)

    def test_reject_untrusted_edits_and_ambiguous_scope(self):
        plan = variants(self.groups, 'first')[1]
        with self.assertRaises(ValueError):
            mutate(self.source, 'strtobool', dict(plan, tokens=['a"b']))
        with self.assertRaises(ValueError):
            mutate(self.source * 2, 'strtobool', plan)
        with self.assertRaises(ValueError):
            vocabulary('strtobool', self.source.replace('"1"', '"0"'))


if __name__ == '__main__':
    unittest.main()
