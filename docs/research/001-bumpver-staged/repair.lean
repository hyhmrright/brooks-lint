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

namespace BumpVersion
open BatchUpdate

/-- Literal, non-overlapping replacement for the default major version bump.
    Keep a hit flag so the preflight reads only the predicate. -/
def scan : List Char → Bool × List Char
  | [] => (false, [])
  | '1' :: '.' :: '0' :: '.' :: '0' :: rest =>
    (true, "2.0.0".toList ++ (scan rest).2)
  | c :: rest =>
    let (hit, chars) := scan rest
    (hit, c :: chars)

/-- Default version search, with a single-line nonempty literal on UTF-8/LF
regular files. Both serialized and original current version are "1.0.0". -/
def mismatch (d : Disk) (p : String) : Bool :=
  !(scan (d p).toList).1

/-- ConfiguredFile.replace re-reads the target and opens it in write mode
even if its bytes would stay the same. -/
def replaceAll (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    let rest := replaceAll (write d p (String.mk (scan (d p).toList).2)) ps
    ⟨rest.failure, p :: rest.writes, rest.disk⟩

def original (d : Disk) (ps : List String) : Result :=
  match ps.find? (mismatch d) with
  | some bad => ⟨some bad, [], d⟩
  | none => replaceAll d ps

def perFile (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    if mismatch d p then ⟨some p, [], d⟩
    else
      let applied := replaceAll d [p]
      let rest := perFile applied.disk ps
      ⟨rest.failure, applied.writes ++ rest.writes, rest.disk⟩

/-- An uncaught VersionNotFoundException at the CPython module entry exits 1. -/
def exitCode (r : Result) : Nat := if r.failure.isSome then 1 else 0

end BumpVersion

namespace VersionCLIs
open BatchUpdate

/-- In the single-line LF profile tbump stages exactly one Patch per matching file.
    The default search is literal and the entire line is rewritten at commit. -/
def tbumpPatch (text : String) : Option String :=
  let (found, chars) := BumpVersion.scan text.toList
  if found then some (String.mk chars) else none

def updatedTbumpConfig (ps : List String) : String :=
  "[version]\ncurrent = \"2.0.0\"\nregex = '(?P<major>\\d+)\\.(?P<minor>\\d+)\\.(?P<patch>\\d+)'\n" ++
  "[git]\nmessage_template = 'Bump to {new_version}'\ntag_template = 'v{new_version}'\n" ++
  String.join (ps.map fun p => "[[file]]\nsrc = '" ++ p ++ "'\n")

def bumpConfig (ps : List String) (version : String) : String :=
  "[bumpver]\ncurrent_version = \"" ++ version ++ "\"\nversion_pattern = \"MAJOR.MINOR.PATCH\"\n" ++
  "commit = false\ntag = false\npush = false\n[bumpver.file_patterns]\n" ++
  String.join (ps.map fun p => "\"" ++ p ++ "\" = ['version = {version}']\n")

def tbumpTargets (ps : List String) : List Target :=
  ps.map (fun p => ⟨p, tbumpPatch⟩)

/-- ConfigFileUpdater.set_new_version updates the in-memory TOML document.
    Its disk write is the first action of Executor.run, after get_patches returns. -/
def tbump (d : Disk) (ps : List String) : Result :=
  match prepare d (tbumpTargets ps) with
  | .error p => ⟨some p, [], d⟩
  | .ok patches =>
    commit d (("tbump.toml", updatedTbumpConfig ps) :: patches)

/-- The concrete bumpver witnesses use just the successful version line
    and the unmatched line. This projection covers those fixture inputs. -/
def bumpverPatch (text : String) : Option String :=
  if text = "version = 1.0.0\n" then some "version = 2.0.0\n" else none

def bumpver (d : Disk) (ps : List String) : Result :=
  let data := ps.map (fun p => (⟨p, bumpverPatch⟩ : Target))
  let config : Target := ⟨"bumpver.toml", fun _ => some (bumpConfig ps "2.0.0")⟩
  eager d (data ++ [config])

def exitCode (r : Result) : Nat := if r.failure.isSome then 1 else 0

def paths := ["first.txt", "middle.txt", "last.txt"]

def initial (bad : String) : Disk := fun p =>
  if p = "bumpver.toml" then bumpConfig paths "1.0.0"
  else if p = bad then "version absent\n" else "version = 1.0.0\n"

/-- A native-comparable witness includes every listed target and the full TOML file. -/
def witness (bad : String) (written : List String) : Prop :=
  let d := initial bad
  let r := bumpver d paths
  r.failure = some bad ∧ exitCode r = 1 ∧ r.writes = written ∧
    (paths.map r.disk = paths.map (fun p => if written.contains p then "version = 2.0.0\n" else d p)) ∧
    r.disk "first.txt" ≠ d "first.txt" ∧ r.disk "bumpver.toml" = d "bumpver.toml"

end VersionCLIs

namespace VersionCLIs
open BatchUpdate

/-- Materializing iter_rewritten finishes every ordered read, match and
    replacement in memory before opening the first write handle. -/
def bumpverStage (d : Disk) (targets : List Target) : Result :=
  staged d targets

/-- Projection of the recorded CLI profile onto concrete target operations.
    The universal rejection theorem below also permits other pure matchers. -/
def bumpverStaged (d : Disk) (ps : List String) : Result :=
  let data := ps.map (fun p => (⟨p, bumpverPatch⟩ : Target))
  let config : Target := ⟨"bumpver.toml", fun text =>
    if text = bumpConfig ps "1.0.0" then some (bumpConfig ps "2.0.0") else none⟩
  bumpverStage d (data ++ [config])

private theorem rejectedDuringPreparation (d : Disk) {bad : Target} {targets : List Target}
    (member : bad ∈ targets) (mismatch : bad.patch (d bad.path) = none) :
    ∃ path, prepare d targets = .error path := by
  induction member with
  | head => exact ⟨bad.path, by rw [prepare, mismatch]⟩
  | tail first _ ih =>
    obtain ⟨path, rejected⟩ := ih
    cases h : first.patch (d first.path) with
    | none => exact ⟨first.path, by rw [prepare, h]⟩
    | some _ => exact ⟨path, by rw [prepare, h, rejected]; rfl⟩

end VersionCLIs

open BatchUpdate VersionCLIs

theorem reviewedContract (d : Disk) (targets : List Target) (bad : Target)
    (member : bad ∈ targets) (mismatch : bad.patch (d bad.path) = none) :
    let r := bumpverStage d targets
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨path, rejected⟩ := rejectedDuringPreparation d member mismatch
  dsimp only [bumpverStage, staged]
  rw [rejected]
  exact ⟨rfl, rfl, rfl, rfl⟩
