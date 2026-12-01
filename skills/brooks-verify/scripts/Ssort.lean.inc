namespace Ssort

abbrev Disk := Autoflake.Disk

def oldText := "second = first + 1\nfirst = 1\n"
def newText := "first = 1\nsecond = first + 1\n"
def fixtureSort (s : String) := if s = oldText then newText else s

/-- For distinct named files, discovery yields paths in argument order.
    The CLI counts failed reads, continues sorting and exits 1 on any failure.
    The shared traversal records the ordered writes to the present files. -/
def original := Autoflake.workers fixtureSort

def repaired (d : Disk) (ps : List String) :=
  Autoflake.preflightWith fixtureSort d ps ps

def paths := ["first.py", "middle.py", "last.py"]
def initial : Disk := fun p => if p = "middle.py" || p = "last.py" then some oldText else none

def firstWitness : Prop :=
  let r := original initial paths
  initial "first.py" = none ∧ r.failure = some "first.py" ∧ r.exitCode = 1 ∧
    r.writes = ["middle.py", "last.py"] ∧ paths.map r.disk = [none, some newText, some newText] ∧
    r.disk "middle.py" ≠ initial "middle.py" ∧ r.disk "last.py" ≠ initial "last.py"

end Ssort
