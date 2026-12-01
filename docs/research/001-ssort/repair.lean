import Std

namespace BatchUpdate

/-- File contents at each path. Only target reads/writes are modeled. -/
abbrev Disk := String → String

/-- A pure validation step returns the proposed replacement, or rejects the file. -/
structure Target where
  path : String
  patch : String → Option String

structure Result where
  failure : Option String
  writes : List String
  disk : Disk

def write (disk : Disk) (path contents : String) : Disk :=
  fun key => if key = path then contents else disk key

def eager (disk : Disk) : List Target → Result
  | [] => ⟨none, [], disk⟩
  | t :: ts =>
    match t.patch (disk t.path) with
    | none => ⟨some t.path, [], disk⟩
    | some text =>
      let rest := eager (write disk t.path text) ts
      ⟨rest.failure, t.path :: rest.writes, rest.disk⟩

/-- Preparation always reads the original disk. On rejection the earlier
proposals are discarded; successful preparation preserves their order. -/
def prepare (disk : Disk) : List Target → Except String (List (String × String))
  | [] => .ok []
  | t :: ts =>
    match t.patch (disk t.path) with
    | none => .error t.path
    | some text => (prepare disk ts).map ((t.path, text) :: ·)

def commit (disk : Disk) : List (String × String) → Result
  | [] => ⟨none, [], disk⟩
  | (path, text) :: ps =>
    let rest := commit (write disk path text) ps
    ⟨rest.failure, path :: rest.writes, rest.disk⟩

def staged (disk : Disk) (ts : List Target) : Result :=
  match prepare disk ts with
  | .error path => ⟨some path, [], disk⟩
  | .ok ps => commit disk ps

theorem commitSuccess (disk : Disk) (ps : List (String × String)) :
    (commit disk ps).failure = none ∧ (commit disk ps).writes = ps.map Prod.fst := by
  induction ps generalizing disk with
  | nil => exact ⟨rfl, rfl⟩
  | cons head tail ih =>
    obtain ⟨p, text⟩ := head
    obtain ⟨hf, hw⟩ := ih (write disk p text)
    exact ⟨hf, congrArg (p :: ·) hw⟩

theorem stagedRejected (disk : Disk) (ts : List Target) (bad : String)
    (h : prepare disk ts = .error bad) :
    (staged disk ts).failure = some bad ∧
    (staged disk ts).writes = [] ∧ (staged disk ts).disk = disk := by
  unfold staged
  rw [h]
  exact ⟨rfl, rfl, rfl⟩

theorem stagedNoWrites (disk : Disk) (ts : List Target) (bad : String)
    (h : (staged disk ts).failure = some bad) :
    (staged disk ts).writes = [] ∧ (staged disk ts).disk = disk := by
  cases hp : prepare disk ts with
  | error path => exact (stagedRejected disk ts path hp).2
  | ok patches =>
    unfold staged at h
    rw [hp] at h
    change (commit disk patches).failure = some bad at h
    rw [(commitSuccess disk patches).1] at h
    cases h

def firstPath := "package.json"
def secondPath := ".claude-plugin/plugin.json"
def oldJSON := "{\"version\": \"1.0.0\"}\n"
def newJSON := "{\"version\": \"2.0.0\"}\n"

def exampleDisk : Disk :=
  fun p => if p = secondPath then "{}\n" else oldJSON

/-- Agrees with the single substitution and count check on the two JSON
inputs reached in the witness. Other text is outside this concrete example. -/
def examplePatch (text : String) : Option String :=
  if text = oldJSON then some newJSON else none

def firstTarget : Target := ⟨firstPath, examplePatch⟩
def secondTarget : Target := ⟨secondPath, examplePatch⟩

theorem eagerWitness (tail : List Target) :
    let ts := firstTarget :: secondTarget :: tail
    (eager exampleDisk ts).failure = some secondPath ∧
    (eager exampleDisk ts).writes = [firstPath] ∧
    exampleDisk firstPath = oldJSON ∧
    (eager exampleDisk ts).disk firstPath = newJSON ∧
    newJSON ≠ oldJSON := by
  exact ⟨rfl, rfl, rfl, rfl, by decide⟩

theorem exampleRejects (tail : List Target) :
    prepare exampleDisk (firstTarget :: secondTarget :: tail) = .error secondPath := rfl

theorem stagedAccepted (disk : Disk) (ts : List Target) (ps : List (String × String))
    (h : prepare disk ts = .ok ps) :
    (staged disk ts).failure = none ∧ (staged disk ts).writes = ps.map Prod.fst ∧
    (staged disk ts).disk = (commit disk ps).disk := by
  unfold staged
  rw [h]
  exact ⟨(commitSuccess disk ps).1, (commitSuccess disk ps).2, rfl⟩

end BatchUpdate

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

open Autoflake

theorem preflightRejects (clean : String → String) (d : Disk) (paths schedule : List String)
    (missing : ∃ p ∈ paths, d p = none) :
    let r := preflightWith clean d paths schedule
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  cases h : paths.find? (fun q => (d q).isNone) with
  | none =>
    have present := List.find?_eq_none.mp h p member
    simp [absent] at present
  | some q => simp [preflightWith, h]

theorem reviewedContract (d : Disk) (paths schedule : List String)
    (missing : ∃ p ∈ paths, d p = none) :
    let r := repaired d paths schedule
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureClean d paths schedule missing

theorem reviewedSsortContract (d : Ssort.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := Ssort.repaired d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects Ssort.fixtureSort d ps ps missing
