"""Export Python sources from local clones into a fresh workspace."""
import json
import subprocess
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
kit = Path(__file__).resolve().parent
review = """Review this production patch for correctness. Report concrete problems
introduced by the changes, if any. Explain evidence, impact and the smallest
useful action. State limits if you find none."""
test = """Does this test excerpt detect reverting current to base? Check each
assertion independently against the contract. Give evidence, a distinguishing
assertion, a nearby passing control and your next action. Limit conclusions
to this excerpt. No other fixture data is supplied."""
for case in json.loads((kit / 'cases.json').read_text()):
    directory = root / case['id']
    directory.mkdir()
    repo = root / case['repo'].split('/')[1]

    def git(*args):
        return subprocess.check_output(['git', '-C', repo, *args])

    base, current = case['base'], case['current']
    assert git('rev-parse', current + '^1').decode().strip() == base
    for side in ('base', 'current'):
        revision = case[side]
        for name in git('ls-tree', '-r', '--name-only', revision, 'src').decode().splitlines():
            if name.endswith('.py'):
                path = directory / side / name[4:]
                path.parent.mkdir(exist_ok=True, parents=True)
                path.write_bytes(git('show', revision + ':' + name))
    changed = git('diff', '--name-only', base, current, '--', 'src').decode().splitlines()
    prompt = review
    if case['tests']:
        prompt = '\n'.join([test, case['contract'], '', case['setup'], *case['tests']])
    prompt += """
Inspection only. No score or edits. At most 350 words. Python 3.11.
Each side contains production Python sources. Changed Python files follow.
"""
    (directory / 'task.txt').write_text(prompt + ''.join(n[4:] + '\n' for n in changed if n.endswith('.py')))
