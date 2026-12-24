"""Post-run challenge for the twelve locale registrations. Run offline."""
import json
from pathlib import Path
import sys

root = Path(sys.argv[1]).resolve()
case, side = sys.argv[2:]
if not sys.flags.isolated or not sys.flags.dont_write_bytecode:
    raise SystemExit('Use an isolated interpreter with bytecode disabled.')
locales = 'mk-latn uz lo am ka kk ur si sq uk ta zu'.split()
language = {f'R{i:02}': name for i, name in enumerate(locales, 12)}[case]
sys.path[:0] = [str(root / case / side), str(root / 'dep')]
import arrow

t = arrow.get(2024, 1, 1, 1)


def observe(call):
    try:
        return call()
    except Exception as exc:
        return type(exc).__name__


def formatted(pattern, value=t):
    return value.format(pattern, locale=language)


def restored(pattern):
    return arrow.get(formatted(pattern), pattern, locale=language).format('YYYY-MM-DD')


print(json.dumps([
    observe(lambda: formatted('hh A')),
    observe(lambda: formatted('hh A', t.shift(hours=12))),
    observe(lambda: restored('YYYY-MM-DD')),
    observe(lambda: restored('YYYY-MM-Do')),
    observe(lambda: t.humanize(t, locale=language, only_distance=True)),
], ensure_ascii=False))
