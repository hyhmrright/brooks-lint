"""Invoke the unmodified published console entry and audit named filesystem mutations."""
import importlib
import json
import os
from pathlib import Path
import sys

# Spawned pool workers on macOS reload this module as __mp_main__. Linux fork
# workers inherit the hook and descriptor. A single append records each event.
sys.path.insert(0, os.environ['STUDY_SITE'])
paths = {os.path.abspath(name): name for name in json.loads(os.environ['STUDY_PATHS'])}
fd = os.open('trace.jsonl', os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)


def audit(event, args):
    if event == 'open' and args[2] & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND):
        affected = args[:1]
    elif event == 'os.rename':
        affected = args[:2]
    elif event in ('os.remove', 'os.truncate'):
        affected = args[:1]
    else:
        return
    for value in affected:
        if isinstance(value, (str, bytes)):
            name = paths.get(os.path.abspath(os.fsdecode(value)))
            if name:
                os.write(fd, (json.dumps([event, name]) + '\n').encode())


sys.addaudithook(audit)
if __name__ == '__main__':
    tool, entry, *args = sys.argv[1:]
    sys.argv = [tool, *args]
    module, function = entry.split(':')
    raise SystemExit(getattr(importlib.import_module(module), function)())
