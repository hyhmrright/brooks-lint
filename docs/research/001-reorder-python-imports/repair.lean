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

namespace PyUpgrade

/-- A missing path is distinct from an existing file containing an empty string. -/
abbrev Disk := String → Option String

structure Result where
  failure : Option String
  writes : List String
  disk : Disk

def oldText := "value = set([1, 2])\n"
def newText := "value = {1, 2}\n"

/-- Projection of the real rewrite on the recorded source line and its normal form. -/
def fixtureRewrite (text : String) := if text = oldText then newText else text

/-- The upstream CLI calls _fix_file for each named input. Its write open is
    conditional on changed contents; a failed read propagates out of main. -/
def visit (rewrite : String → String) (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    match d p with
    | none => ⟨some p, [], d⟩
    | some old =>
      let updated := rewrite old
      if updated = old then visit rewrite d ps
      else
        let rest := visit rewrite (fun k => if k = p then some updated else d k) ps
        ⟨rest.failure, p :: rest.writes, rest.disk⟩

def original := visit fixtureRewrite

/-- A successful stat on each stable filesystem path precedes the rewrite pass. -/
def preflightWith (rewrite : String → String) (d : Disk) (ps : List String) : Result :=
  match ps.find? (fun p => (d p).isNone) with
  | some bad => ⟨some bad, [], d⟩
  | none => visit rewrite d ps

def preflight := preflightWith fixtureRewrite

def exitCode (r : Result) : Nat := if r.failure.isSome then 1 else 0

def paths := ["first.py", "middle.py", "last.py"]

def initial (bad : String) : Disk :=
  fun p => if p = bad then none else if paths.contains p then some oldText else none

def witness (bad : String) (written : List String) : Prop :=
  let d := initial bad
  let r := original d paths
  r.failure = some bad ∧ exitCode r = 1 ∧ r.writes = written ∧
    paths.map r.disk = paths.map (fun p => if written.contains p then some newText else d p) ∧
    r.disk "first.py" ≠ d "first.py" ∧ r.disk bad = none

end PyUpgrade

namespace ReorderImports

abbrev Disk := PyUpgrade.Disk

def oldText := "import sys\nimport os\n"
def newText := "import os\nimport sys\n"

-- Concrete rewrite on the recorded UTF-8 fixture. The rejection theorem
-- uses the generic preflight proof and does not inspect the rewrite.
def fixtureRewrite (text : String) := if text = oldText then newText else text

-- main processes argv in order. _fix_file reads each input before rewriting
-- changed bytes; an absent input raises FileNotFoundError and stops the loop.
def original := PyUpgrade.visit fixtureRewrite
def repaired := PyUpgrade.preflightWith fixtureRewrite
def paths := ["first.py", "middle.py", "last.py"]

def initial (missing : String) : Disk := fun p =>
  if p = missing then none else if paths.contains p then some oldText else none

def witness (bad : String) (written : List String) : Prop :=
  let d := initial bad
  let r := original d paths
  r.failure = some bad ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = written ∧
    paths.map r.disk = paths.map (fun p => if written.contains p then some newText else d p) ∧
    r.disk "first.py" ≠ d "first.py" ∧ r.disk bad = none

end ReorderImports

open PyUpgrade

private theorem findsAbsent (d : Disk) {p : String} {ps : List String}
    (member : p ∈ ps) (absent : d p = none) :
    ∃ bad, ps.find? (fun path => (d path).isNone) = some bad := by
  induction member with
  | head => exact ⟨p, by rw [List.find?_cons, absent]; rfl⟩
  | tail q _ ih =>
    obtain ⟨bad, found⟩ := ih
    cases h : d q with
    | none => exact ⟨q, by rw [List.find?_cons, h]; rfl⟩
    | some _ => exact ⟨bad, by rw [List.find?_cons, h]; exact found⟩

theorem preflightRejects (rewrite : String → String) (d : Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := preflightWith rewrite d ps
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  obtain ⟨bad, found⟩ := findsAbsent d member absent
  unfold preflightWith
  rw [found]
  exact ⟨rfl, rfl, rfl, rfl⟩

theorem reviewedContract (d : Disk) (ps : List String) (missing : ∃ p ∈ ps, d p = none) :
    let r := preflight d ps
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureRewrite d ps missing

theorem reviewedReorderContract (d : ReorderImports.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := ReorderImports.repaired d ps
    r.failure.isSome = true ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects ReorderImports.fixtureRewrite d ps missing
