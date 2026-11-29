"""Rebuild the repair and compare source-bound Lean conclusions against real reorder-python-imports runs."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / '001-independent'))
from checker_replay import invoke, require
from missing_wheel_replay import blind, lean_value, run

TOOL = 'reorder-python-imports'
PATHS, _, _, _ = blind['fixture'](TOOL, None)


def audit(work, program, fixed, rows):
    schedule = 'repaired' if fixed else 'original'
    lines = [program, 'set_option maxRecDepth 8192']
    if fixed:
        lines.append("""
theorem auditContract (d : ReorderImports.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := ReorderImports.repaired d ps
    r.failure.isSome = true ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedReorderContract d ps missing
""")
    else:
        for index, row in enumerate(rows[1:3], 1):
            bad = json.dumps(row['bad_target'])
            writes = json.dumps([path for _, path in row['mutations']])
            initial = ', '.join(lean_value(row['before_hex'][p]) for p in PATHS)
            final = ', '.join(lean_value(row['after_hex'][p]) for p in PATHS)
            lines.append(f"""
theorem auditWitness{index} :
    let paths : List String := {json.dumps(PATHS)}
    let d := ReorderImports.initial {bad}
    let r := ReorderImports.original d paths
    paths.map d = [{initial}] ∧ r.failure = some {bad} ∧ PyUpgrade.exitCode r = 1 ∧
    r.writes = {writes} ∧ paths.map r.disk = [{final}] ∧ r.disk "first.py" ≠ d "first.py" ∧
    r.disk {bad} = none := by exact ⟨rfl, reviewedCounterexamples.{index}⟩""")
    names = ['auditContract'] if fixed else ['auditWitness1', 'auditWitness2']
    # Convert the observed initial disk and the full output of each CLI run to Lean propositions.
    for i, row in enumerate(rows):
        require(set(row['before_hex']) == set(row['after_hex']) == set(PATHS), 'Incomplete disk snapshot')
        require(all(event == 'open' for event, _ in row['mutations']), row)
        before = ''.join(f'if p = {json.dumps(p)} then {lean_value(value)} else '
                         for p, value in row['before_hex'].items()) + 'none'
        failed = 'some ' + json.dumps(row['bad_target']) if row['bad_target'] else 'none'
        writes = json.dumps([p for _, p in row['mutations']])
        facts = [f'r.failure = {failed}', f'PyUpgrade.exitCode r = {row["exit_code"]}', f'r.writes = {writes}']
        facts.extend(f'r.disk {json.dumps(p)} = {lean_value(value)}' for p, value in row['after_hex'].items())
        name = 'auditRun' + str(i)
        lines.append(f'theorem {name} : let d : ReorderImports.Disk := fun p => {before}\n'
                     f'    let r := ReorderImports.{schedule} d {json.dumps(PATHS)}\n'
                     f'    {" ∧ ".join(facts)} := by decide')
        names.append(name)
    lines.extend('#print axioms ' + name for name in names)
    path = work / 'Audit.lean'
    path.write_text('\n'.join(lines) + '\n')
    run = invoke(['lean', path], work, check=False)
    require(run.returncode == 0 and not run.stderr and run.stdout.strip().splitlines() ==
            [f"'{name}' does not depend on any axioms" for name in names], run.stdout + run.stderr)
    return names


if __name__ == '__main__':
    run(HERE, TOOL, '9b5c9603ca54842eeb771966d885bb0bd368dd46', 'classify_imports',
        ('middle.py', 'last.py'), audit)
