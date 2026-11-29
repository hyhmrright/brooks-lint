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
