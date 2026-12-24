"""Export Python sources from local clones into a fresh workspace."""
import io
import json
import subprocess
import sys
import tarfile
from pathlib import Path

root = Path(sys.argv[1]).resolve()
kit = Path(__file__).resolve().parent
review = """Review this production patch for correctness. Report concrete problems
introduced by the changes, if any. Explain evidence, impact and the smallest
useful action. State limits if you find none."""
test = """Does this test excerpt detect reverting current to base? Check each
assertion independently with fresh setup against the contract. Give evidence, a distinguishing
assertion, a nearby passing control and your next action. Limit conclusions
to this excerpt. No other fixture data is supplied."""
for case in json.loads((kit / 'cases.json').read_text()):
    directory = root / case['id']
    directory.mkdir()
    repo = case['repo'].split('/')[1]

    def git(*args):
        return subprocess.check_output(['git', '-C', root / repo, *args])

    package = {'python-json-logger': 'pythonjsonlogger', 'requests-cache': 'requests_cache'}.get(repo, repo.removeprefix('python-'))
    source = ('src/' if repo in ('prettytable','python-json-logger') else '') + package
    base, current = case['base'], case['current']
    assert git('rev-parse', current + '^1').decode().strip() == base
    for side in ('base', 'current'):
        revision = case[side]

        archive = git('archive', revision, source)
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            sources = {m.name: tar.extractfile(m).read() for m in tar if m.isfile() and m.name.endswith('.py')}
        for name, content in sources.items():
            path = directory / side / name.removeprefix("src/")
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(content)
        if package == 'prettytable':
            (directory / side / package / '_version.py').write_text('__version__ = "0.0.0"\n')
    changed = git('diff', '--name-only', base, current, "--", source).decode().splitlines()
    prompt = review
    if case['tests']:
        prompt = '\n'.join([test, case['contract'], '', case['setup'], *case['tests']])
    prompt += """
Inspection only. No score or edits. At most 350 words. Python 3.11.
Each side contains production Python sources. Changed Python files follow.
"""
    (directory / 'task.txt').write_text(prompt + ''.join(n.removeprefix("src/") + "\n" for n in changed if n.startswith(source + "/") and n.endswith('.py')))
