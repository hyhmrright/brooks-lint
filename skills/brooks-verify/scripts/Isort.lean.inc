namespace Isort

abbrev Disk := String → Option String

structure Result where
  failure : Option String
  exitCode : Nat
  writes : List String
  disk : Disk

def oldText := "import sys\nimport os\n"
def sortedText := "import os\nimport sys\n"

/-- The recorded import pair and its sorted form. The failure theorem does
    not depend on how an existing file is sorted. -/
def fixtureSort (text : String) := if text = oldText then sortedText else text

/-- files.find records broken paths and yields the rest in argument order.
    For stable named files, sorting can change bytes but never membership. -/
def missingPaths (d : Disk) (ps : List String) := ps.filter fun p => (d p).isNone

def sortPresent (sort : String → String) (d : Disk) : List String → List String × Disk
  | [] => ([], d)
  | p :: ps =>
    match d p with
    | none => sortPresent sort d ps
    | some old =>
      let text := sort old
      if text = old then sortPresent sort d ps else
        let (writes, final) := sortPresent sort (fun q => if q = p then some text else d q) ps
        (p :: writes, final)

/-- isort.main fails for broken paths only when no file could be attempted.
    A successful change installs one sorted file by renaming its temporary. -/
def run (sort : String → String) (d : Disk) (ps : List String) : Result :=
  let missing := missingPaths d ps
  let (writes, final) := sortPresent sort d ps
  let code := if !missing.isEmpty && !(ps.any fun p => (d p).isSome) then 1 else 0
  ⟨missing.head?, code, writes, final⟩

def original := run fixtureSort

/-- The repair checks all explicit arguments before starting discovery/sorting. -/
def preflightWith (sort : String → String) (d : Disk) (ps : List String) : Result :=
  match missingPaths d ps with
  | bad :: _ => ⟨some bad, 1, [], d⟩
  | [] => run sort d ps

def repaired := preflightWith fixtureSort

def paths := ["first.py", "middle.py", "last.py"]
def initial : Disk := fun p => if p = "middle.py" || p = "last.py" then some oldText else none

def firstWitness : Prop :=
  let r := original initial paths
  r.failure = some "first.py" ∧ r.exitCode = 0 ∧ r.writes = ["middle.py", "last.py"] ∧
    paths.map r.disk = [none, some sortedText, some sortedText] ∧
    r.disk "middle.py" ≠ initial "middle.py"

end Isort
