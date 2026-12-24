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

    package = repo.removeprefix('python-')
    source = {"flask-session":"src/flask_session","tablib":"src/tablib"}.get(repo, package)
    base, current = case['base'], case['current']
    assert git('rev-parse', current + '^1').decode().strip() == base
    for side in ('base', 'current'):
        revision = case[side]

        paths = [source]
        if 'catalog' in case:
            paths = ['holidays/*.py']
            if side == 'current':
                paths.append(case['catalog'])
        archive = git('archive', revision, *paths)
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            sources = {m.name: tar.extractfile(m).read() for m in tar if m.isfile() and m.name.endswith(('.py','.po')) and "/test/" not in m.name and "/tests/" not in m.name}
        for name, content in sources.items():
            path = directory / side / name.removeprefix("src/")
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(content)
        if "catalog" in case and side == "current":
            po = directory / side / case["catalog"]
            subprocess.run(["msgfmt", "--check-format", "-o", po.with_suffix(".mo"), po], check=True)
    changed = git('diff', '--name-only', base, current, "--", source).decode().splitlines()
    prompt = review
    if 'catalog' in case:
        prompt += "\nThe added catalog is included as " + case['catalog'] + ". Assume compiled catalogs in normal installs. Evaluate runtime behavior, not wording preferences."
    if case['tests']:
        prompt = '\n'.join([test, case['contract'], '', case['setup'], *case['tests']])
    prompt += """
Inspection only. No score or edits. At most 350 words. Python 3.11.
Each side contains production Python sources. Changed Python files follow.
"""
    (directory / 'task.txt').write_text(prompt + ''.join(n.removeprefix("src/") + "\n" for n in changed if "/test/" not in n and "/tests/" not in n and (n == source or n.startswith(source + "/")) and n.endswith('.py')))
