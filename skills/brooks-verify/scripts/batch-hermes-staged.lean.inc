
namespace HermesFixed

def first := "hermes_cli/__init__.py"
def last := "pyproject.toml"

inductive Outcome where
  | raised
  | returnedNone

structure Result where
  outcome : Outcome
  writes : List String
  disk : BatchUpdate.Disk

/-- An option summarizes the read-only preparation of one whole file.
    Rejection (including a missing required field) is none. -/
def run (d : BatchUpdate.Disk) (python toml : Option String) : Result :=
  match python, toml with
  | some p, some t =>
    ⟨.returnedNone, [first, last], BatchUpdate.write (BatchUpdate.write d first p) last t⟩
  | _, _ => ⟨.raised, [], d⟩

end HermesFixed

open HermesFixed

theorem reviewedContract (d : BatchUpdate.Disk) (python toml : Option String)
    (missing : python = none ∨ toml = none) :
    let r := run d python toml
    r.outcome = .raised ∧ r.writes = [] ∧ r.disk = d := by
  rcases missing with h | h
  · subst python
    exact ⟨rfl, rfl, rfl⟩
  · subst toml
    cases python <;> exact ⟨rfl, rfl, rfl⟩

theorem preparedSuccess (d : BatchUpdate.Disk) (p t : String) :
    let r := run d (some p) (some t)
    r.outcome = .returnedNone ∧ r.writes = [first, last] ∧
    r.disk = BatchUpdate.write (BatchUpdate.write d first p) last t :=
  ⟨rfl, rfl, rfl⟩
