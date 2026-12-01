"""Rebuild the repair and compare source-bound Lean conclusions against real ssort runs."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import invoke, require
from missing_wheel_replay import blind, lean_value, run

TOOL = 'ssort'
PATHS, _, _, _ = blind['fixture'](TOOL, None)


def audit(work, program, fixed, rows):
    schedule = 'repaired' if fixed else 'original'
    lines = [program, 'set_option maxRecDepth 8192']
    if fixed:
        lines.append("""
theorem auditContract (d : Ssort.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := Ssort.repaired d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedSsortContract d ps missing
""")
    else:
        lines.append(r'''theorem auditContract :
            let ps := ["first.py", "middle.py", "last.py"]
            let d := Ssort.initial
            let r := Ssort.original d ps
            d "first.py" = none ∧ r.failure = some "first.py" ∧ r.exitCode = 1 ∧
            r.writes = ["middle.py", "last.py"] ∧
            ps.map r.disk = [none, some "first = 1\nsecond = first + 1\n", some "first = 1\nsecond = first + 1\n"] ∧
            r.disk "middle.py" ≠ d "middle.py" ∧ r.disk "last.py" ≠ d "last.py" := reviewedContract''')
    names = ['auditContract']
    # Convert the observed initial disk and the full output of each CLI run to Lean propositions.
    for i, row in enumerate(rows):
        require(set(row['before_hex']) == set(row['after_hex']) == set(PATHS), 'Incomplete disk snapshot')
        require(all(event == 'open' for event, _ in row['mutations']), row)
        before = ''.join(f'if p = {json.dumps(p)} then {lean_value(value)} else '
                         for p, value in row['before_hex'].items()) + 'none'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        writes = json.dumps([p for _, p in row['mutations']])
        facts = [f'r.failure = {failed}', f'r.exitCode = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {lean_value(value)}' for p, value in row['after_hex'].items())
        name = 'auditRun' + str(i)
        lines.append(f'theorem {name} : let d : Ssort.Disk := fun p => {before}\n'
                     f'    let r := Ssort.{schedule} d {json.dumps(PATHS)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
        names.append(name)
    lines.extend('#print axioms ' + name for name in names)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    expected = [f"'{name}' does not depend on any axioms" for name in names]
    if fixed:
        expected[0] = "'auditContract' depends on axioms: [propext, Quot.sound]"
    require(run.returncode == 0 and not run.stderr and run.stdout.strip().splitlines() == expected,
            run.stdout + run.stderr)
    return names[1:] if fixed else names


if __name__ == '__main__':
    run(HERE, TOOL, '61b79fc2a7a22612bd3319a5a21e473ad4c283a4', 'pathspec',
        ('first.py',), audit)
