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

open Isort

theorem preflightRejects (sort : String → String) (d : Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := preflightWith sort d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  have bad : p ∈ missingPaths d ps := List.mem_filter.mpr ⟨member, by simp [absent]⟩
  cases h : missingPaths d ps with
  | nil => simp [h] at bad
  | cons q qs => simp [preflightWith, h]

theorem reviewedContract (d : Disk) (ps : List String) (missing : ∃ p ∈ ps, d p = none) :
    let r := repaired d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureSort d ps missing
