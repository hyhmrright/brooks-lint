"""Offline equivalents of candidate probes that differ from the key.
Each tuple replaces extra setup, the witness or the nearby control.
"""
variants = {
    'R29': ("""from sqlite_utils.utils import RowError
def typed():
    try:
        probe(b'id,v\\n1,a,b')
    except RowError as exc:
        return "extras_key 'v' is already a column name" in str(exc)
    return False""", 'typed()', "probe(b'id,v\\n1,a') == [{'id': '1', 'v': 'a'}]"),
    'R31': ('', "probe(b'v\\tx\\na\\tb\\tc') == [{'v': 'a', 'x': 'b'}]", None),
    'R32': ('', "d.most_common == [('a', 2), (None, 2)]", 'd.num_null == 2'),
    'R34': ('', "probe(dict(id=1,b=3)) == 1 and t.get(1)['b'] == 3", None),
    'R38': ('', "list(t.search('hello', columns=iter(['v']))) == [{'v': 'hello'}] * 2",
            "list(t.search('hello', columns=['v'])) == [{'v': 'hello'}] * 2"),
    'R39': ('', None, "len(list(t.search('hello',limit=2,offset=1))) == 1"),
}
variants.update({
    'R40': ('', None, "probe('ab') == 'ab_fts'"),
    'R41': ('', 'a.detect_fts() is None', None),
    'R42': ('', """db.execute("SELECT sql FROM sqlite_master WHERE type = 'view' AND name = ?", ("v",)).fetchall() == [(original,)]""", None),
})


def setup(identifier, source, neighbor=False):
    if identifier == 'R43' and neighbor:
        return source.replace("a''b", 'ab')
    if identifier == 'R41':
        return source.split("db.execute('CREATE VIRTUAL")[0]
    if identifier == 'R42':
        return source.replace('try:', "original = db['v'].schema\ntry:")
    return source

variants.update({
    'R43': ('', None, "t.default_values['v'] == 'ab'"),
    'R48': ('', None, "m.SqliteDict('x.db') is not None"),
})

variants.update({
    'R46': ("""import sqlite3
probe('y')
def names():
    result = m.SqliteDict.get_tablenames('f.db')
    return isinstance(result, list) and sorted(result) == ['x', 'y']""", 'names()',
            """sqlite3.connect('f.db').execute("select name from sqlite_master where type='table' order by name").fetchall() == [('x',), ('y',)]"""),
    'R47': ("""def roundtrip():
    with m.SqliteDict(encode_key=m.encode_key, decode_key=m.decode_key) as x:
        x[(1, 2)] = 1
        return list(x.items()) == [((1, 2), 1)]""", 'roundtrip()', "probe('roundtrip') == 1"),
})
