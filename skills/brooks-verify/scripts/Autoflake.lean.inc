namespace Autoflake

abbrev Disk := String → Option String

structure Result where
  failure : Option String
  exitCode : Nat
  writes : List String
  disk : Disk

def oldText := "import os\n\nprint(1)\n"
def cleanText := "\nprint(1)\n"
def fixtureClean (s : String) := if s = oldText then cleanText else s

/-- For distinct explicit file paths, each worker touches at most its own path.
    Model a worker schedule by linearizing the observed target opens. Missing
    inputs return an error and leave other workers free to finish. -/
def workers (clean : String → String) (d : Disk) : List String → Result
  | [] => ⟨none, 0, [], d⟩
  | p :: ps =>
    match d p with
    | none => { workers clean d ps with failure := some p, exitCode := 1 }
    | some s =>
      let new := clean s
      if new = s then workers clean d ps else
        let r := workers clean (fun q => if q = p then some new else d q) ps
        { r with writes := p :: r.writes }

def original := workers fixtureClean

/-- Before dispatching work the repair tests the input names for existence.
    A rejected batch never enters the worker schedule. -/
def preflightWith (clean : String → String) (d : Disk) (paths schedule : List String) : Result :=
  match paths.find? (fun p => (d p).isNone) with
  | some p => ⟨some p, 1, [], d⟩
  | none => workers clean d schedule

def repaired := preflightWith fixtureClean

def paths := ["first.py", "middle.py", "last.py"]
def initial : Disk := fun p => if p = "middle.py" || p = "last.py" then some oldText else none

def firstWitness : Prop :=
  let schedule := ["middle.py", "last.py", "first.py"]
  let r := original initial schedule
  schedule.Perm paths ∧ initial "first.py" = none ∧ r.failure = some "first.py" ∧
    r.exitCode = 1 ∧ r.writes = ["middle.py", "last.py"] ∧
    paths.map r.disk = [none, some cleanText, some cleanText] ∧
    r.disk "middle.py" ≠ initial "middle.py"

end Autoflake
