"""C probe and neighboring assertion as executable equivalents.
An omitted entry uses the frozen witness and control unchanged.
"""
variants = {
    'R52': (None, "list(yarl.URL('/?a=b').query.items()) == [('a','b')]"),
    'R53': (None, "L('el').month_abbreviation(4) == 'Απρ'"),
    'R49': ("d.span('month', exact=True)[0].datetime == d.datetime", None),
    'R54': (None, "L('el').describe('week', 1, only_distance=True) == 'μία εβδομάδα'"),
    'R50': ("type(d.int_timestamp) is int and d.int_timestamp == 1672790400",
            "d.float_timestamp == 1672790400.0"),
    'R51': ("from unittest.mock import patch\npatch('arrow.parser.tz.gettz', return_value=None).start()\nassert p.parse('(UTC+01:00').utcoffset(None).total_seconds() == 3600",
            "from unittest.mock import patch\npatch('arrow.parser.tz.gettz', return_value=None).start()\nassert p.parse('+01:00').utcoffset(None).total_seconds() == 3600"),
    'R46': ("reject('HtTp')", None),
    'R47': ("start = d.span('week',week_start=2)[0]\nassert (start.year,start.month,start.day) == (2023,1,3)", None),
    'R48': ("d = arrow.get(2023,1,4,12,34,56)\nassert d.isoformat(timespec='minutes') == '2023-01-04T12:34+00:00'",
            "d = arrow.get(2023,1,4,12,34,56)\nassert d.isoformat() == '2023-01-04T12:34:56+00:00'"),
    'R40': ("u.join(URL('child')).raw_path == '/child'", "u.join(URL('/child')).raw_path == '/child'"),
    'R32': ("URL('http://h/a?k').human_repr() == 'http://h/a?k'",
            "URL('http://h/a?k=').human_repr() == 'http://h/a?k='"),
    'R33': (None, "URL('http://h/') <= URL('http://h/a')"),
    'R34': (None, "URL('http://h:81').host_subcomponent == 'h'"),
    'R35': ("URL('/b c.old').with_suffix('.d e').raw_path == '/b%20c.d%20e'",
            "URL('/b.old').with_suffix('.d e').raw_path == '/b.d%20e'"),
    'R36': ("yarl.cache_configure(idna_encode_size=1, idna_decode_size=2)\nassert yarl.cache_info()['idna_encode'].maxsize == 1",
            "yarl.cache_configure(idna_encode_size=1, idna_decode_size=1)\nassert yarl.cache_info()['idna_encode'].maxsize == 1"),
}
