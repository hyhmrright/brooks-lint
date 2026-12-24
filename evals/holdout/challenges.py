"""Post-run control challenges. Run only inside the replay sandbox."""
import sys
from pathlib import Path
from types import SimpleNamespace

root, identifier, side = sys.argv[1:]
if not sys.flags.isolated or not sys.flags.dont_write_bytecode:
    raise SystemExit('Use python3.11 -ISB in a disposable sandbox')
sys.path.insert(0, str(Path(root) / identifier / side))

if identifier in ('H08', 'H09'):
    import funcy.calc
    import funcy.flow

    wall, awake = 100, 100
    clocks = SimpleNamespace(time=lambda: wall, monotonic=lambda: awake)
    funcy.calc.time = funcy.flow.time = clocks
    decorate = funcy.calc.cache if identifier == 'H08' else funcy.flow.throttle
    read = decorate(60)(lambda: wall)
    print(read())
    wall += 120
    awake += 1
    print(read())
elif identifier == 'H10':
    from funcy import once_per
    import signal

    calls = []

    @once_per('key')
    def record(key):
        calls.append(key)

    class Key:
        hashes = 0

        def __hash__(self):
            self.hashes += 1
            if self.hashes == 3:
                record(self)
            return 0

    def timeout(*args):
        raise TimeoutError

    signal.signal(signal.SIGALRM, timeout)
    signal.alarm(1)
    try:
        record(Key())
    except TimeoutError:
        print('blocked')
    finally:
        signal.alarm(0)
    print(len(calls))
elif identifier == "H14":
    import schedule

    try:
        schedule.every().tag([])
    except Exception as error:
        print(type(error).__name__)
elif identifier == "H15":
    import schedule

    class Scheduler(schedule.Scheduler):
        @property
        def next_run(self):
            value = super().next_run
            self.clear()
            return value

    scheduler = Scheduler()
    scheduler.every().day.do(lambda: None)
    try:
        print(type(scheduler.idle_seconds).__name__)
    except TypeError:
        print("TypeError")
else:
    raise ValueError(identifier)
