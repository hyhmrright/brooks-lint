namespace Punch
open BatchUpdate

structure Outcome where
  mismatch : Option String
  exitCode : Nat
  writes : List String
  disk : Disk

def recordPath := "punch_version.py"
def record (major : String) := "major = " ++ major ++ "\nminor = 0\npatch = 0\n"

/-- The recorded profile supplies one of two complete version lines per file.
    The universal staging theorem below works with arbitrary pure patch functions. -/
def patch (text : String) : Option String :=
  if text = "Version 1.0.0\n" then some "Version 2.0.0\n" else none

def targets (paths : List String) : List Target := paths.map fun p => ⟨p, patch⟩

/-- The original catches ValueError around the whole data loop and warns.
    Control then reaches Version.to_file and returns success. -/
def original (d : Disk) (paths : List String) : Outcome :=
  let r := eager d (targets paths)
  ⟨r.failure, 0, r.writes ++ [recordPath], write r.disk recordPath (record "2")⟩

/-- The repair plans all data replacements before applying them. Both data
    writes and the final record write occur in the accepted branch. -/
def planned (d : Disk) (ts : List Target) : Outcome :=
  match prepare d ts with
  | .error path => ⟨some path, 1, [], d⟩
  | .ok ps =>
    let r := commit d (ps ++ [(recordPath, record "2")])
    ⟨none, 0, r.writes, r.disk⟩

def repaired (d : Disk) (paths : List String) : Outcome :=
  planned d (targets paths)

end Punch
