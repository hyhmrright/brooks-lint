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

namespace Rpl
open BatchUpdate

structure Outcome where
  mismatch : Option String
  exitCode : Nat
  writes : List String
  disk : Disk

/-- The UTF-8 fixed-string profile requires one or more literal matches per
    input. Replacement consumes all non-overlapping occurrences. -/
private def replaceVersion : List Char → Option (List Char)
  | '1' :: '.' :: '0' :: '.' :: '0' :: tail =>
      some ("2.0.0".toList ++ (replaceVersion tail).getD tail)
  | c :: tail => (replaceVersion tail).map (c :: ·)
  | [] => none

def patch (text : String) : Option String :=
  (replaceVersion text.toList).map String.mk

/-- First missed target is a model observation. Upstream prints an aggregate
    match count. A miss discards its temporary output and scanning continues. -/
def original (d : Disk) : List String → Outcome
  | [] => ⟨none, 0, [], d⟩
  | p :: ps =>
    match patch (d p) with
    | none => { original d ps with mismatch := some p }
    | some text =>
      let r := original (write d p text) ps
      { r with writes := p :: r.writes }

/-- The preflight count pass sends replacement output to /dev/null. Under the
    pinned flags its zero-count condition is exactly a failed literal patch. -/
def firstMiss (d : Disk) : List String → Option String
  | [] => none
  | p :: ps => if (patch (d p)).isNone then some p else firstMiss d ps

/-- Only a successful preflight enters the original replacement loop. Scratch
    file writes and cleanup are outside the named-target write contract. -/
def repaired (d : Disk) (paths : List String) : Outcome :=
  match firstMiss d paths with
  | some p => ⟨some p, 1, [], d⟩
  | none => original d paths

def firstMismatch : Disk := fun p =>
  if p = "first.txt" then "Version 0.9.0\n" else "Version 1.0.0\n"

end Rpl

open BatchUpdate Rpl

theorem reviewedContract (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : patch (d p) = none) :
    let r := repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  have rejected : ∃ bad, firstMiss d paths = some bad := by
    induction member with
    | head => exact ⟨p, by simp [firstMiss, mismatch]⟩
    | tail first _ ih =>
      obtain ⟨bad, hb⟩ := ih
      cases h : patch (d first) with
      | none => exact ⟨first, by simp [firstMiss, h]⟩
      | some text => exact ⟨bad, by simp [firstMiss, h, hb]⟩
  obtain ⟨bad, hb⟩ := rejected
  simp [repaired, hb]

theorem cliRejectsMismatch (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : patch (d p) = none) :
    let r := repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d paths p member mismatch
