"""Evaluate frozen admission independently of all native observations."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from samples import CONTRACTS, HERE, PIN, ROOT, TOOLS, packages


def frozen(path):
    return subprocess.check_output(['git', 'show', f'{PIN}:{path}'], cwd=ROOT)


def predict(work, site):
    folder = work / 'checker'
    folder.mkdir()
    scripts = 'skills/brooks-verify/scripts'
    for name in subprocess.check_output(['git', 'ls-tree', '--name-only', PIN + ':' + scripts], cwd=ROOT).decode().splitlines():
        (folder / name).write_bytes(frozen(scripts + '/' + name))
    results = {}
    for tool, (policy, archive, entry) in TOOLS.items():
        spec = work / 'contract.json'
        spec.write_bytes(frozen(f'docs/research/{CONTRACTS[policy]}/contract.json'))
        def probe(source):
            p = subprocess.run([sys.executable, '-I', folder / 'verify_batch.py', source, spec],
                               cwd=work, capture_output=True, text=True, timeout=60)
            report = json.loads(p.stdout)
            if p.returncode != {'verified': 0, 'counterexample': 1, 'unverified': 2}[report['status']]:
                raise ValueError(report)
            if report['status'] == 'unverified' and 'lean_certificate' in report:
                raise ValueError(report)
            if 'source' in report:
                report['source'] = source.name
            return dict(input=source.name, sha256=hashlib.sha256(source.read_bytes()).hexdigest(), report=report)
        row = dict(policy=policy, contract_sha256=hashlib.sha256(spec.read_bytes()).hexdigest(),
                   release=probe(HERE / 'distributions' / archive))
        if policy == 'version':
            # The older, source-based 001 route is also applicable to version pattern failure.
            spec.write_bytes(frozen('docs/research/logic-lens-001/contract.json'))
            module = site / entry.split(':')[0].replace('.', '/')
            source = module.with_suffix('.py')
            row['general_source'] = probe(source if source.is_file() else module / '__init__.py')
        results[tool] = row
    return dict(frozen_commit=PIN, samples=results)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        packages(work / 'site')
        print(json.dumps(predict(work, work / 'site'), indent=2))
